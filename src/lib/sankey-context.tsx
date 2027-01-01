import {
  createContext,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {ReactNode, RefObject} from 'react';
import {
  hasWork,
  isSavingEnabled,
  loadSession,
  saveBackup,
  saveEditorState,
  setSavingEnabled,
} from '@/lib/sankey/editor-state';
import type {Backup, EditorState} from '@/lib/sankey/editor-state';
import {parseDiagram} from '@/lib/sankey/parser';
import type {ParsedDiagram} from '@/lib/sankey/parser';
import {
  coerceSetting,
  defaultSettings,
  nonDefaultSettings,
  sanitizeSettings,
  settingKeys,
} from '@/lib/sankey/settings';
import type {SettingKey, SankeySettings} from '@/lib/sankey/settings';

const SAVE_DELAY_MS = 300;

interface SankeyEditor extends EditorState {
  setInput: (input: string) => void;
  setSetting: <K extends SettingKey>(key: K, value: SankeySettings[K]) => void;
  resetSettings: () => void;
  setNodePosition: (name: string, x: number, y: number) => void;
  releaseNodePosition: (name: string) => void;
  resetNodePositions: () => void;
  /**
   * Swaps in a new diagram. Keeps current settings unless `settings` is passed (e.g. from an
   * imported file header), in which case unspecified settings reset to defaults. Whatever was there
   * is kept as `backup` unless it was untouched.
   */
  replaceInput: (input: string, message: string, settings?: Partial<SankeySettings>) => void;
  /** The diagram that was replaced last. It survives reloads until dismissed or until the input is edited. */
  backup: Backup | undefined;
  /** A short message over the editor, e.g. about an import or share link that failed. Gone when the input changes or it is dismissed. */
  notice: string | undefined;
  showNotice: (message: string) => void;
  dismissNotice: () => void;
  /** Brings the backup back, replacing the current diagram. */
  restoreBackup: () => void;
  dismissBackup: () => void;
  /** Whether the diagram is saved in this browser. A per-browser preference: share links and "Reset all settings" leave it alone. */
  savingEnabled: boolean;
  /** Turning it off deletes what is stored and keeps the diagram in memory; turning it on saves the diagram right away. */
  setSavingEnabled: (enabled: boolean) => void;
  /** The settings the reset buttons return to. */
  defaults: SankeySettings;
  /** Parsed from the input with low priority, so typing stays responsive on big inputs. */
  diagram: ParsedDiagram;
  svgRef: RefObject<SVGSVGElement | null>;
  /** The box around the diagram stage, to size the canvas after it. */
  stageBoxRef: RefObject<HTMLDivElement | null>;
}

const SankeyContext = createContext<SankeyEditor | null>(null);

export function useSankey(): SankeyEditor {
  const editor = useContext(SankeyContext);
  if (!editor) throw new Error('useSankey must be used within a SankeyProvider');
  return editor;
}

export function SankeyProvider({children}: {children: ReactNode}) {
  const [session] = useState(loadSession);
  const [state, setState] = useState(session.state);
  const [backup, setBackup] = useState(session.backup);
  const [notice, setNotice] = useState(
    session.unreadableLink ? 'This share link could not be read, it may be incomplete.' : undefined,
  );
  const [savingEnabled, setSaving] = useState(isSavingEnabled);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  // What this tab last saved or loaded; a share link is saved as a whole.
  const saved = useRef(session.fromShareLink ? undefined : session.state);

  const deferredInput = useDeferredValue(state.input);
  // SankeyDiagram memoises the layout on the diagram's identity, so it must only change with the input.
  const diagram = useMemo(() => parseDiagram(deferredInput), [deferredInput]);

  useEffect(() => {
    // Drop a share link from the address bar, so a reload restores the saved edits instead. With
    // saving off there are none: the link stays and a reload reopens it.
    if (savingEnabled && (session.fromShareLink || session.unreadableLink)) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
  }, [session, savingEnabled]);

  useEffect(() => saveBackup(backup), [backup]);

  useEffect(() => {
    // Another tab may have flipped the saving switch.
    const sync = () => setSaving(isSavingEnabled());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    // Another tab may have saved newer work, so only what this tab changed is written.
    const save = () => {
      // While saving is off nothing counts as saved, so the edits are written once it is back on.
      if (state === saved.current || !isSavingEnabled()) return;
      saveEditorState(state, saved.current);
      saved.current = state;
    };
    const timer = setTimeout(save, SAVE_DELAY_MS);
    const saveWhenLeaving = () => {
      if (document.visibilityState === 'hidden') save();
    };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', saveWhenLeaving);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', saveWhenLeaving);
    };
  }, [state]);

  const editor: SankeyEditor = {
    ...state,
    diagram,
    svgRef,
    stageBoxRef,
    backup,
    defaults: defaultSettings,
    savingEnabled,
    setSavingEnabled: (enabled) => {
      setSavingEnabled(enabled);
      setSaving(enabled);
      if (!enabled) return;
      saveEditorState(state);
      saveBackup(backup);
      saved.current = state;
    },
    setInput: (input) => {
      setState((current) => ({...current, input}));
      setBackup(undefined);
      setNotice(undefined);
    },
    setSetting: (key, value) => {
      const settingValue = coerceSetting(key, value);
      if (settingValue === undefined) return;
      setState((current) => ({
        ...current,
        settings: {...current.settings, [key]: settingValue},
      }));
    },
    resetSettings: () => setState((current) => ({...current, settings: defaultSettings})),
    setNodePosition: (name, x, y) =>
      setState((current) => ({
        ...current,
        nodePositions: {...current.nodePositions, [name]: {x, y}},
      })),
    releaseNodePosition: (name) =>
      setState((current) => ({
        ...current,
        nodePositions: Object.fromEntries(
          Object.entries(current.nodePositions).filter(([other]) => other !== name),
        ),
      })),
    resetNodePositions: () => setState((current) => ({...current, nodePositions: {}})),
    replaceInput: (input, message, importedSettings) => {
      const nextSettings = importedSettings
        ? {...defaultSettings, ...sanitizeSettings(importedSettings)}
        : state.settings;
      const settingsUnchanged = settingKeys.every(
        (key) => nextSettings[key] === state.settings[key],
      );
      if (input === state.input && settingsUnchanged) return;
      const overwritesCustomSettings =
        !settingsUnchanged && Object.keys(nonDefaultSettings(state.settings)).length > 0;
      // Replacing an empty or built-in diagram keeps an earlier backup of real work, now described
      // by this message, unless this import would also overwrite customized settings.
      setBackup(
        hasWork(state) || overwritesCustomSettings
          ? {message, state}
          : backup && {...backup, message},
      );
      setNotice(undefined);
      setState({
        ...state,
        input,
        settings: nextSettings,
        nodePositions: input === state.input ? state.nodePositions : {},
      });
    },
    notice,
    showNotice: setNotice,
    dismissNotice: () => setNotice(undefined),
    restoreBackup: () => {
      if (!backup) return;
      setState(backup.state);
      setBackup(undefined);
      setNotice(undefined);
    },
    dismissBackup: () => setBackup(undefined),
  };

  return <SankeyContext.Provider value={editor}>{children}</SankeyContext.Provider>;
}

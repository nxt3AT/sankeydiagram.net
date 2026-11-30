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
  initialBackup,
  initialEditorState,
  saveBackup,
  saveEditorState,
} from '@/lib/sankey/editor-state';
import type {Backup, EditorState} from '@/lib/sankey/editor-state';
import {parseDiagram} from '@/lib/sankey/parser';
import type {ParsedDiagram} from '@/lib/sankey/parser';
import {readShareUrl} from '@/lib/sankey/share-link';
import {coerceSetting, defaultSettings} from '@/lib/sankey/settings';
import type {SettingKey, SankeySettings} from '@/lib/sankey/settings';

const SAVE_DELAY_MS = 300;

interface SankeyEditor extends EditorState {
  setInput: (input: string) => void;
  setSetting: <K extends SettingKey>(key: K, value: SankeySettings[K]) => void;
  resetSettings: () => void;
  setNodePosition: (name: string, x: number, y: number) => void;
  releaseNodePosition: (name: string) => void;
  resetNodePositions: () => void;
  /** Swaps in a new diagram (settings stay). Whatever was there is kept as `backup` unless it was untouched. */
  replaceInput: (input: string, message: string) => void;
  /** The diagram that was replaced last, if any; it survives reloads until dismissed. */
  backup: Backup | undefined;
  /** Brings the backup back and keeps the diagram it replaces as the new backup. */
  restoreBackup: () => void;
  dismissBackup: () => void;
  /** Parsed from the input with low priority, so typing stays responsive on big inputs. */
  diagram: ParsedDiagram;
  svgRef: RefObject<SVGSVGElement | null>;
}

const SankeyContext = createContext<SankeyEditor | null>(null);

export function useSankey(): SankeyEditor {
  const editor = useContext(SankeyContext);
  if (!editor) throw new Error('useSankey must be used within a SankeyProvider');
  return editor;
}

export function SankeyProvider({children}: {children: ReactNode}) {
  const [state, setState] = useState<EditorState>(initialEditorState);
  const [backup, setBackup] = useState<Backup | undefined>(initialBackup);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const deferredInput = useDeferredValue(state.input);
  const diagram = useMemo(() => parseDiagram(deferredInput), [deferredInput]);

  useEffect(() => {
    // Drop a share link from the address bar so a reload restores the saved edits instead.
    if (readShareUrl(window.location.search)) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
  }, []);

  useEffect(() => saveBackup(backup), [backup]);

  useEffect(() => {
    const save = () => saveEditorState(state);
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
    backup,
    setInput: (input) => setState((current) => ({...current, input})),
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
    replaceInput: (input, message) => {
      if (input === state.input) return;
      if (hasWork(state)) setBackup({message, state});
      setState({...state, input, nodePositions: {}});
    },
    restoreBackup: () => {
      if (!backup) return;
      setBackup({message: 'Went back to your previous diagram.', state});
      setState(backup.state);
    },
    dismissBackup: () => setBackup(undefined),
  };

  return <SankeyContext.Provider value={editor}>{children}</SankeyContext.Provider>;
}

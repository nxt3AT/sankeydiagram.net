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
import {initialEditorState, saveEditorState} from '@/lib/sankey/editor-state';
import type {EditorState} from '@/lib/sankey/editor-state';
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
  resetNodePositions: () => void;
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
  const svgRef = useRef<SVGSVGElement | null>(null);

  const deferredInput = useDeferredValue(state.input);
  const diagram = useMemo(() => parseDiagram(deferredInput), [deferredInput]);

  useEffect(() => {
    // Drop a share link from the address bar so a reload restores the saved edits instead.
    if (readShareUrl(window.location.search)) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => saveEditorState(state), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const editor: SankeyEditor = {
    ...state,
    diagram,
    svgRef,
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
    resetNodePositions: () => setState((current) => ({...current, nodePositions: {}})),
  };

  return <SankeyContext.Provider value={editor}>{children}</SankeyContext.Provider>;
}

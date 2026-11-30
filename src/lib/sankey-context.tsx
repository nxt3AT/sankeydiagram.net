import {createContext, useCallback, useContext, useMemo, useRef, useState} from 'react';
import type {ReactNode} from 'react';
import {produce} from 'immer';
import {parseInput} from '@/lib/sankey-parser';
import {DEFAULT_INPUT, DEFAULT_SETTINGS} from '@/lib/sankey-types';
import type {NodePositionOverrides, ParsedFlow, SankeySettings} from '@/lib/sankey-types';
import {loadFromShareLink} from '@/lib/sankey-export';

// ---------------------------------------------------------------------------
// Context shape
// ---------------------------------------------------------------------------

interface SankeyContextValue {
  /** Raw input text from the textarea. */
  input: string;
  setInput: (text: string) => void;

  /** All diagram settings. */
  settings: SankeySettings;
  updateSetting: <TKey extends keyof SankeySettings>(
    key: TKey,
    value: SankeySettings[TKey],
  ) => void;
  resetSettings: () => void;

  /** Parsed flows derived from input. */
  flows: ParsedFlow[];

  /** Manual node position overrides from drag & drop. */
  nodePositions: NodePositionOverrides;
  setNodePosition: (name: string, x: number, y: number) => void;
  resetNodePositions: () => void;
  hasManualPositions: boolean;

  /** Reference to the SVG element for exports. */
  svgRef: React.RefObject<SVGSVGElement | null>;
}

const SankeyContext = createContext<SankeyContextValue | null>(null);

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useSankey(): SankeyContextValue {
  const ctx = useContext(SankeyContext);
  if (!ctx) {
    throw new Error('useSankey must be used within a SankeyProvider');
  }
  return ctx;
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

function getInitialState(): {input: string; settings: SankeySettings} {
  // Check URL params for share link data (client-side only)
  if (typeof window !== 'undefined') {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.has('content')) {
      const {content, settings} = loadFromShareLink(searchParams);
      return {
        input: content ?? DEFAULT_INPUT,
        settings: {...DEFAULT_SETTINGS, ...settings},
      };
    }
  }

  return {input: DEFAULT_INPUT, settings: {...DEFAULT_SETTINGS}};
}

export function SankeyProvider({children}: {children: ReactNode}) {
  const initialState = useRef(getInitialState());

  const [input, setInput] = useState(initialState.current.input);
  const [settings, setSettings] = useState<SankeySettings>(initialState.current.settings);
  const [nodePositions, setNodePositions] = useState<NodePositionOverrides>({});
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Derive parsed flows from input
  const flows = useMemo(() => {
    try {
      return parseInput(input);
    } catch (err) {
      console.debug(err);
      return [];
    }
  }, [input]);

  // Prune stale position overrides when flows change
  const prunedNodePositions = useMemo(() => {
    const currentNodeNames = new Set<string>();
    for (const flow of flows) {
      currentNodeNames.add(flow.source);
      currentNodeNames.add(flow.target);
    }

    const pruned: NodePositionOverrides = {};
    let changed = false;
    for (const [name, pos] of Object.entries(nodePositions)) {
      if (currentNodeNames.has(name)) {
        pruned[name] = pos;
      } else {
        changed = true;
      }
    }

    // Only update state if something was actually pruned
    if (changed) {
      // Use a microtask to avoid setState during render
      queueMicrotask(() => setNodePositions(pruned));
    }

    return changed ? pruned : nodePositions;
  }, [flows, nodePositions]);

  const hasManualPositions = Object.keys(prunedNodePositions).length > 0;

  const updateSetting = useCallback(
    <TKey extends keyof SankeySettings>(key: TKey, value: SankeySettings[TKey]) => {
      setSettings((prev) =>
        produce(prev, (draft) => {
          draft[key] = value;
        }),
      );
    },
    [],
  );

  const resetSettings = useCallback(() => {
    setSettings({...DEFAULT_SETTINGS});
  }, []);

  const setNodePosition = useCallback((name: string, x: number, y: number) => {
    setNodePositions((prev) => ({...prev, [name]: {x, y}}));
  }, []);

  const resetNodePositions = useCallback(() => {
    setNodePositions({});
  }, []);

  const value = useMemo<SankeyContextValue>(
    () => ({
      input,
      setInput,
      settings,
      updateSetting,
      resetSettings,
      flows,
      nodePositions: prunedNodePositions,
      setNodePosition,
      resetNodePositions,
      hasManualPositions,
      svgRef,
    }),
    [
      input,
      settings,
      updateSetting,
      resetSettings,
      flows,
      prunedNodePositions,
      setNodePosition,
      resetNodePositions,
      hasManualPositions,
    ],
  );

  return <SankeyContext.Provider value={value}>{children}</SankeyContext.Provider>;
}

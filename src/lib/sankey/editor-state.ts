import type {NodePositionOverrides} from '@/lib/sankey/layout';
import {sanitizePositions} from '@/lib/sankey/positions';
import {readShareUrl} from '@/lib/sankey/share-link';
import {defaultSettings, nonDefaultSettings, sanitizeSettings} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';
import {isRecord} from '@/lib/utils';

const STORAGE_KEY = 'sankeydiagram.net:editor:v1';

export interface EditorState {
  input: string;
  settings: SankeySettings;
  nodePositions: NodePositionOverrides;
}

export const defaultInput = `// Example: Monthly Budget
Salary [1500] Budget
Freelance [500] Budget
Budget [800] Rent
Budget [?] Groceries
Budget [?] Entertainment
Budget [fill] Savings
Rent [800] Landlord
Groceries [300] Supermarket
Groceries [100] Farmers Market
Entertainment [100] Streaming
Entertainment [200] Dining Out
Savings [fill] Investment Account`;

export const defaultEditorState: EditorState = {
  input: defaultInput,
  settings: defaultSettings,
  nodePositions: {},
};

function readStored(): EditorState {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!isRecord(stored)) return defaultEditorState;
    return {
      input: typeof stored.input === 'string' ? stored.input : defaultInput,
      settings: {...defaultSettings, ...sanitizeSettings(stored.settings)},
      nodePositions: sanitizePositions(stored.nodePositions),
    };
  } catch {
    return defaultEditorState;
  }
}

/** The state to start the editor with: a share link in the URL, else what was stored, else the defaults. */
export function initialEditorState(): EditorState {
  if (typeof window === 'undefined') return defaultEditorState;
  const shared = readShareUrl(window.location.search);
  if (shared) {
    return {
      input: shared.input,
      settings: {...defaultSettings, ...shared.settings},
      nodePositions: shared.nodePositions,
    };
  }
  return readStored();
}

export function saveEditorState({input, settings, nodePositions}: EditorState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({input, settings: nonDefaultSettings(settings), nodePositions}),
    );
  } catch {
    // Storage can be full or blocked; the editor still works without persistence.
  }
}

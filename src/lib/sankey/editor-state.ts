import type {NodePositionOverrides} from '@/lib/sankey/layout';
import {sanitizePositions} from '@/lib/sankey/positions';
import {readShareUrl} from '@/lib/sankey/share-link';
import {defaultSettings, nonDefaultSettings, sanitizeSettings} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';
import {isRecord} from '@/lib/utils';

const STORAGE_KEY = 'sankeydiagram.net:editor:v1';
const BACKUP_KEY = 'sankeydiagram.net:backup:v1';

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

function readStorage(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    if (value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked; the editor still works without persistence.
  }
}

function parseState(raw: unknown): EditorState | undefined {
  if (!isRecord(raw)) return undefined;
  return {
    input: typeof raw.input === 'string' ? raw.input : defaultInput,
    settings: {...defaultSettings, ...sanitizeSettings(raw.settings)},
    nodePositions: sanitizePositions(raw.nodePositions),
  };
}

function serializeState({input, settings, nodePositions}: EditorState) {
  return {input, settings: nonDefaultSettings(settings), nodePositions};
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
  return parseState(readStorage(STORAGE_KEY)) ?? freshEditorState();
}

/** A first visit starts with a canvas shaped like the phone's stage, where 16:9 would be unreadably small. */
function freshEditorState(): EditorState {
  const phone = window.matchMedia?.('(max-width: 39.99rem) and (orientation: portrait)').matches;
  return phone
    ? {...defaultEditorState, settings: {...defaultSettings, canvasWidth: 1000, canvasHeight: 800}}
    : defaultEditorState;
}

export function saveEditorState(state: EditorState): void {
  writeStorage(STORAGE_KEY, serializeState(state));
}

/** A diagram that was replaced and can be brought back. */
export interface Backup {
  /** What happened to the diagram, e.g. "Opened a shared diagram." */
  message: string;
  state: EditorState;
}

/** Whether replacing this state would throw away something the user wrote. */
export function hasWork({input}: EditorState): boolean {
  return input.trim() !== '' && input !== defaultInput;
}

/** The saved diagram a share link is about to replace, else the backup left by an earlier session. */
export function initialBackup(): Backup | undefined {
  if (typeof window === 'undefined') return undefined;
  const shared = readShareUrl(window.location.search);
  const stored = parseState(readStorage(STORAGE_KEY));
  if (shared && stored && hasWork(stored) && stored.input !== shared.input) {
    return {message: 'Opened a shared diagram.', state: stored};
  }
  const saved = readStorage(BACKUP_KEY);
  if (!isRecord(saved) || typeof saved.message !== 'string') return undefined;
  const state = parseState(saved.state);
  return state && {message: saved.message, state};
}

export function saveBackup(backup: Backup | undefined): void {
  writeStorage(
    BACKUP_KEY,
    backup && {message: backup.message, state: serializeState(backup.state)},
  );
}

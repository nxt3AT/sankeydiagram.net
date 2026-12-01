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

/** Phones, in either orientation; the one definition of a small screen. */
export const SMALL_SCREEN = '(max-width: 39.99rem), (max-height: 30rem)';

/** Settings a first visit starts with. The phone stage fits the canvas height and scrolls sideways, so a low and wide canvas keeps labels readable and apart. */
export function deviceDefaults(): SankeySettings {
  return window.matchMedia?.(SMALL_SCREEN).matches
    ? {...defaultSettings, canvasWidth: 960, canvasHeight: 400}
    : defaultSettings;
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

function readBackup(): Backup | undefined {
  const saved = readStorage(BACKUP_KEY);
  if (!isRecord(saved) || typeof saved.message !== 'string') return undefined;
  const state = parseState(saved.state);
  return state && {message: saved.message, state};
}

export interface Session {
  state: EditorState;
  /** A diagram that was replaced and can still be brought back. */
  backup?: Backup;
  fromShareLink: boolean;
}

/**
 * What the editor starts with: a share link in the URL (backing up the saved diagram it replaces),
 * else what was stored, else the defaults.
 */
export function loadSession(): Session {
  const shared = readShareUrl(window.location.search);
  const stored = parseState(readStorage(STORAGE_KEY));
  const backup = readBackup();
  if (!shared) {
    return {
      state: stored ?? {...defaultEditorState, settings: deviceDefaults()},
      backup,
      fromShareLink: false,
    };
  }
  return {
    state: {
      input: shared.input,
      settings: {...defaultSettings, ...shared.settings},
      nodePositions: shared.nodePositions,
    },
    backup:
      stored && hasWork(stored) && stored.input !== shared.input
        ? {message: 'Opened a shared diagram.', state: stored}
        : backup,
    fromShareLink: true,
  };
}

export function saveBackup(backup: Backup | undefined): void {
  writeStorage(
    BACKUP_KEY,
    backup && {message: backup.message, state: serializeState(backup.state)},
  );
}

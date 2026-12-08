import type {NodePositionOverrides} from '@/lib/sankey/layout';
import {sanitizePositions} from '@/lib/sankey/positions';
import {readShareUrl} from '@/lib/sankey/share-link';
import {defaultSettings, nonDefaultSettings, sanitizeSettings} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';
import {examples} from '@/lib/sankey/examples';
import {isMediumScreen, isSmallScreen} from '@/lib/sankey/small-screen';
import {isRecord} from '@/lib/utils';

const STORAGE_KEY = 'sankeydiagram.net:editor:v1';
const BACKUP_KEY = 'sankeydiagram.net:backup:v1';
/** Present only while the user has turned saving off; a per-browser preference, not a diagram setting. */
const SAVING_OFF_KEY = 'sankeydiagram.net:storage-off:v1';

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

export function isSavingEnabled(): boolean {
  try {
    return localStorage.getItem(SAVING_OFF_KEY) === null;
  } catch {
    return true;
  }
}

/** Turning saving off deletes what is stored. It is checked on every write, so other tabs stop saving too. */
export function setSavingEnabled(enabled: boolean): void {
  try {
    if (enabled) localStorage.removeItem(SAVING_OFF_KEY);
    else localStorage.setItem(SAVING_OFF_KEY, '1');
  } catch {
    // Without storage nothing is saved anyway.
  }
  if (!enabled) clearEditorStorage();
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

/**
 * Settings a first visit starts with. The phone stage fits the canvas height and scrolls sideways, so a low
 * and wide canvas keeps labels readable and apart. Tablets and small laptops get a canvas that is not
 * shrunk to unreadable text.
 */
export function deviceDefaults(): SankeySettings {
  if (isSmallScreen()) return {...defaultSettings, canvasWidth: 960, canvasHeight: 400};
  if (isMediumScreen()) return {...defaultSettings, canvasWidth: 1280, canvasHeight: 720};
  return defaultSettings;
}

/**
 * Saves the state. Other tabs may have saved newer work since `lastSaved` (what this tab last saved or
 * loaded), so only the parts that differ from it replace what is stored; the rest stays as it is there.
 */
export function saveEditorState(state: EditorState, lastSaved?: EditorState): void {
  if (!isSavingEnabled()) return;
  const stored = lastSaved && parseState(readStorage(STORAGE_KEY));
  const part = <K extends keyof EditorState>(key: K): EditorState[K] =>
    stored && state[key] === lastSaved[key] ? stored[key] : state[key];
  writeStorage(
    STORAGE_KEY,
    serializeState({
      input: part('input'),
      settings: part('settings'),
      nodePositions: part('nodePositions'),
    }),
  );
}

/** Forgets the editor state and backup this site stored, e.g. when a stored state breaks it. Keeps the saving preference. */
export function clearEditorStorage(): void {
  writeStorage(STORAGE_KEY, undefined);
  writeStorage(BACKUP_KEY, undefined);
}

/** A diagram that was replaced and can be brought back. */
export interface Backup {
  /** What happened to the diagram, e.g. "Opened a shared diagram." */
  message: string;
  state: EditorState;
}

/** Whether replacing this state would throw away something the user wrote: not the empty input, the default or an example. */
export function hasWork({input}: EditorState): boolean {
  return (
    input.trim() !== '' &&
    input !== defaultInput &&
    !examples.some((example) => example.input === input)
  );
}

function readBackup(): Backup | undefined {
  const saved = readStorage(BACKUP_KEY);
  if (!isRecord(saved) || typeof saved.message !== 'string') return undefined;
  // Without an input the backup would restore the default example instead of anything the user wrote.
  if (!isRecord(saved.state) || typeof saved.state.input !== 'string') return undefined;
  const state = parseState(saved.state);
  return state && {message: saved.message, state};
}

export interface Session {
  state: EditorState;
  /** A diagram that was replaced and can still be brought back. */
  backup?: Backup;
  fromShareLink: boolean;
  /** The URL had a share link that could not be read, so the editor opened with its stored state. */
  unreadableLink: boolean;
}

/**
 * The backup after a share link replaced the stored diagram. As in `replaceInput`, work the link
 * replaces is kept; replacing an empty or built-in diagram keeps an earlier backup, now described
 * by this message instead of what replaced it back then.
 */
function shareLinkBackup(
  stored: EditorState | undefined,
  sharedInput: string,
  backup: Backup | undefined,
): Backup | undefined {
  const message = 'Opened a shared diagram.';
  if (stored && hasWork(stored)) {
    return stored.input === sharedInput ? backup : {message, state: stored};
  }
  return backup && {...backup, message};
}

function readSession(): Session {
  const {search} = window.location;
  const shared = readShareUrl(search);
  const stored = parseState(readStorage(STORAGE_KEY));
  const backup = readBackup();
  if (!shared) {
    return {
      state: stored ?? {...defaultEditorState, settings: deviceDefaults()},
      backup,
      fromShareLink: false,
      unreadableLink: new URLSearchParams(search).has('content'),
    };
  }
  return {
    state: {
      input: shared.input,
      settings: {...defaultSettings, ...shared.settings},
      nodePositions: shared.nodePositions,
    },
    backup: shareLinkBackup(stored, shared.input, backup),
    fromShareLink: true,
    unreadableLink: false,
  };
}

/**
 * What the editor starts with: a share link in the URL (backing up the saved diagram it replaces),
 * else what was stored, else the defaults. Never throws, it runs while the editor mounts.
 */
export function loadSession(): Session {
  try {
    return readSession();
  } catch {
    return {
      state: {...defaultEditorState, settings: deviceDefaults()},
      fromShareLink: false,
      unreadableLink: new URLSearchParams(window.location.search).has('content'),
    };
  }
}

export function saveBackup(backup: Backup | undefined): void {
  if (!isSavingEnabled()) return;
  writeStorage(
    BACKUP_KEY,
    backup && {message: backup.message, state: serializeState(backup.state)},
  );
}

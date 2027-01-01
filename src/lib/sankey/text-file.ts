import {
  coerceSetting,
  nonDefaultSettings,
  settingDefinition,
  settingKeys,
} from '@/lib/sankey/settings';
import type {SankeySettings, SettingKey} from '@/lib/sankey/settings';

export interface SettingsHeaderVersion {
  major: number;
  minor: number;
}

export const SETTINGS_HEADER_VERSION: SettingsHeaderVersion = {major: 1, minor: 0};

export function formatHeaderVersion({major, minor}: SettingsHeaderVersion): string {
  return minor === 0 ? `v${major}` : `v${major}.${minor}`;
}

export const SETTINGS_HEADER_PREFIX = `// sankey-settings ${formatHeaderVersion(SETTINGS_HEADER_VERSION)}:`;

const HEADER_LINE = /^\s*\/\/\s*sankey-settings(?:\s+([^\s:]+))?\s*:(.*)$/i;
const VERSION_TOKEN = /^v(\d+)(?:\.(\d+))?$/i;
const NEEDS_QUOTES = /[\s,"=\\]/;

const SETTINGS_BY_ID = new Map<string, SettingKey>(
  settingKeys.map((key) => [settingDefinition(key).id, key]),
);

export interface ParsedDiagramText {
  input: string;
  /** Present when a `// sankey-settings` header was applied, absent when none was found or an unknown format soft-failed. */
  settings?: Partial<SankeySettings>;
  /** Parsed `v<major>[.<minor>]` version from the header, if present and valid. */
  version?: SettingsHeaderVersion;
}

function parseHeaderVersion(raw: string | undefined): SettingsHeaderVersion | undefined {
  if (!raw) return undefined;
  const match = VERSION_TOKEN.exec(raw);
  if (!match) return undefined;
  return {major: Number(match[1]), minor: match[2] ? Number(match[2]) : 0};
}

/**
 * Formats non-default settings as a single `// sankey-settings v1: key=value, ...` comment line.
 * Returns undefined when every setting matches its default.
 */
export function formatSettingsHeader(settings: Partial<SankeySettings>): string | undefined {
  const changed = nonDefaultSettings(settings);
  const pairs: string[] = [];

  for (const key of settingKeys) {
    const value = changed[key];
    if (value === undefined) continue;
    const definition = settingDefinition(key);
    const formatted =
      definition.type === 'string' || NEEDS_QUOTES.test(String(value))
        ? JSON.stringify(String(value))
        : String(value);
    pairs.push(`${definition.id}=${formatted}`);
  }

  return pairs.length > 0 ? `${SETTINGS_HEADER_PREFIX} ${pairs.join(', ')}` : undefined;
}

/** Prepends the versioned settings comment header to diagram text when any setting differs from default. */
export function formatDiagramText(input: string, settings?: Partial<SankeySettings>): string {
  const header = settings ? formatSettingsHeader(settings) : undefined;
  return header ? `${header}\n${input}` : input;
}

/**
 * Extracts and removes any `// sankey-settings` header lines from the leading comment block of an
 * imported `.txt` file. Supports major and minor versions (`v1`, `v1.1`), falls back to best-effort
 * parsing when the version is missing or unknown, and soft-fails without crashing on unreadable
 * future formats.
 */
export function parseDiagramText(text: string): ParsedDiagramText {
  const withoutBom = text.startsWith('\uFEFF') ? text.slice(1) : text;
  const segments = withoutBom.match(/[^\r\n]*(?:\r\n|\r|\n|$)/g) ?? [];
  if (segments.at(-1) === '') segments.pop();

  let hasHeader = false;
  let applySettings = false;
  let version: SettingsHeaderVersion | undefined;
  const settings: Partial<SankeySettings> = {};
  const kept: string[] = [];
  let inHeaderRegion = true;

  for (const segment of segments) {
    if (inHeaderRegion) {
      const line = segment.replace(/\r?\n$|\r$/, '');
      const match = HEADER_LINE.exec(line);
      if (match) {
        const [, rawVersion, body] = match;
        const parsedVersion = parseHeaderVersion(rawVersion);
        const parsed = parseSettingsPairs(body);
        const hasParsedSettings = Object.keys(parsed).length > 0;

        // An unrecognized non-version word with no valid settings is treated as an ordinary comment.
        if (rawVersion !== undefined && !parsedVersion && !hasParsedSettings) {
          kept.push(segment);
          continue;
        }

        hasHeader = true;
        version ??= parsedVersion;
        for (const [key, value] of Object.entries(parsed)) {
          if (!Object.hasOwn(settings, key)) Object.assign(settings, {[key]: value});
        }

        const isSupportedMajor =
          !parsedVersion || parsedVersion.major <= SETTINGS_HEADER_VERSION.major;
        if (hasParsedSettings || isSupportedMajor || body.trim() === '') {
          applySettings = true;
        }
        continue;
      }
      const trimmed = line.trim();
      if (trimmed !== '' && !trimmed.startsWith('//') && !trimmed.startsWith("'")) {
        inHeaderRegion = false;
      }
    }
    kept.push(segment);
  }

  if (!hasHeader) return {input: text};
  const result: ParsedDiagramText = {input: kept.join('')};
  if (applySettings) result.settings = settings;
  if (version) result.version = version;
  return result;
}

function parseSettingsPairs(body: string): Partial<SankeySettings> {
  const settings: Partial<SankeySettings> = {};
  let index = 0;
  const length = body.length;

  while (index < length) {
    while (index < length && (body[index] === ',' || /\s/.test(body[index]))) index++;
    if (index >= length) break;

    const keyStart = index;
    while (index < length && body[index] !== '=' && body[index] !== ',') index++;
    const rawKey = body.slice(keyStart, index).trim().toLowerCase();

    if (index >= length || body[index] !== '=') continue;
    index++; // consume '='

    while (index < length && /\s/.test(body[index])) index++;

    let rawValue: string | undefined;
    if (index < length && body[index] === '"') {
      const quoteStart = index;
      index++; // consume opening '"'
      let closed = false;
      while (index < length) {
        if (body[index] === '\\') {
          index += 2;
          continue;
        }
        if (body[index] === '"') {
          index++; // consume closing '"'
          closed = true;
          break;
        }
        index++;
      }
      const afterQuote = index;
      while (index < length && body[index] !== ',') index++;
      if (closed && body.slice(afterQuote, index).trim() === '') {
        try {
          const parsed: unknown = JSON.parse(body.slice(quoteStart, afterQuote));
          if (typeof parsed === 'string') rawValue = parsed;
        } catch {
          // Malformed JSON escape sequence; skip this entry and keep parsing the rest.
        }
      }
    } else {
      const valueStart = index;
      while (index < length && body[index] !== ',') index++;
      rawValue = body.slice(valueStart, index).trim();
    }

    if (rawValue === undefined) continue;
    const settingKey = SETTINGS_BY_ID.get(rawKey);
    if (!settingKey) continue;
    const value = coerceSetting(settingKey, rawValue);
    if (value !== undefined) Object.assign(settings, {[settingKey]: value});
  }

  return settings;
}

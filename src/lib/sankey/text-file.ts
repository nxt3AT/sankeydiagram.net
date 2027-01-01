import {
  coerceSetting,
  nonDefaultSettings,
  settingDefinition,
  settingKeys,
} from '@/lib/sankey/settings';
import type {SankeySettings, SettingKey} from '@/lib/sankey/settings';

export const SETTINGS_HEADER_PREFIX = '// sankey-settings:';

const HEADER_LINE = /^\s*\/\/\s*sankey-settings\s*:(.*)$/i;
const NEEDS_QUOTES = /[\s,"=\\]/;

const SETTINGS_BY_ID = new Map<string, SettingKey>(
  settingKeys.map((key) => [settingDefinition(key).id, key]),
);

export interface ParsedDiagramText {
  input: string;
  /** Present when a `// sankey-settings:` header was found, absent otherwise. */
  settings?: Partial<SankeySettings>;
}

/**
 * Formats non-default settings as a single `// sankey-settings: key=value, ...` comment line.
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

/** Prepends the settings comment header to diagram text when any setting differs from default. */
export function formatDiagramText(input: string, settings?: Partial<SankeySettings>): string {
  const header = settings ? formatSettingsHeader(settings) : undefined;
  return header ? `${header}\n${input}` : input;
}

/**
 * Extracts and removes any `// sankey-settings:` header lines from the leading comment block of an
 * imported `.txt` file. Unknown keys and invalid entries are ignored without discarding valid ones.
 */
export function parseDiagramText(text: string): ParsedDiagramText {
  const withoutBom = text.startsWith('\uFEFF') ? text.slice(1) : text;
  const segments = withoutBom.match(/[^\r\n]*(?:\r\n|\r|\n|$)/g) ?? [];
  if (segments.at(-1) === '') segments.pop();

  let hasHeader = false;
  const settings: Partial<SankeySettings> = {};
  const kept: string[] = [];
  let inHeaderRegion = true;

  for (const segment of segments) {
    if (inHeaderRegion) {
      const line = segment.replace(/\r?\n$|\r$/, '');
      const match = HEADER_LINE.exec(line);
      if (match) {
        hasHeader = true;
        for (const [key, value] of Object.entries(parseSettingsPairs(match[1]))) {
          if (!Object.hasOwn(settings, key)) Object.assign(settings, {[key]: value});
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

  return hasHeader ? {input: kept.join(''), settings} : {input: text};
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

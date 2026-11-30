import {
  compressToBase64,
  compressToEncodedURIComponent,
  decompressFromBase64,
  decompressFromEncodedURIComponent,
} from 'lz-string';
import type {NodePositionOverrides} from '@/lib/sankey/layout';
import {sanitizePositions} from '@/lib/sankey/positions';
import {
  SETTING_PARAM_PREFIX,
  coerceSetting,
  nonDefaultSettings,
  settingDefinition,
  settingKeys,
} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';

const POSITIONS_PARAM = 'sankey-node-positions';

export interface SharedDiagram {
  input: string;
  settings: Partial<SankeySettings>;
  nodePositions: NodePositionOverrides;
}

/** Root-relative link that opens the editor with this diagram. Only non-default settings are included. */
export function buildShareUrl(
  input: string,
  settings: Partial<SankeySettings> = {},
  nodePositions: NodePositionOverrides = {},
): string {
  const params = [`content=${encodeURIComponent(compressToBase64(input))}`];

  const changed = nonDefaultSettings(settings);
  for (const key of settingKeys) {
    const value = changed[key];
    if (value === undefined) continue;
    const name = SETTING_PARAM_PREFIX + settingDefinition(key).id;
    params.push(`${name}=${encodeURIComponent(String(value))}`);
  }

  if (Object.keys(nodePositions).length > 0) {
    const rounded = Object.entries(nodePositions).map(([name, {x, y}]) => [
      name,
      {x: Math.round(x), y: Math.round(y)},
    ]);
    const packed = compressToEncodedURIComponent(JSON.stringify(Object.fromEntries(rounded)));
    params.push(`${POSITIONS_PARAM}=${encodeURIComponent(packed)}`);
  }
  return `/?${params.join('&')}`;
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/**
 * Reads a query string written by `buildShareUrl` or by any v1 version of the site (raw base64
 * content with `+ / =`, settings as v1 indexes, stray parameters). Undefined without readable content.
 */
export function readShareUrl(search: string): SharedDiagram | undefined {
  const params = new Map<string, string>();
  for (const pair of search.replace(/^\?/, '').split('&')) {
    const separator = pair.indexOf('=');
    if (separator > 0) params.set(decode(pair.slice(0, separator)), pair.slice(separator + 1));
  }

  const content = params.get('content');
  if (content === undefined) return undefined;
  // Base64 never contains spaces, so one that survived decoding was a `+` turned into a space.
  const input = decompressFromBase64(decode(content).replace(/ /g, '+'));
  if (input === null) return undefined;

  const settings: Partial<SankeySettings> = {};
  for (const key of settingKeys) {
    const raw = params.get(SETTING_PARAM_PREFIX + settingDefinition(key).id);
    const value =
      raw === undefined ? undefined : coerceSetting(key, decode(raw.replace(/\+/g, ' ')));
    if (value !== undefined) Object.assign(settings, {[key]: value});
  }

  const packed = params.get(POSITIONS_PARAM);
  return {input, settings, nodePositions: sanitizePositions(readPositions(packed))};
}

function readPositions(packed: string | undefined): unknown {
  try {
    return packed ? JSON.parse(decompressFromEncodedURIComponent(decode(packed))) : undefined;
  } catch {
    return undefined;
  }
}

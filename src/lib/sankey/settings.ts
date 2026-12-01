import {paletteNames} from '@/lib/sankey/palettes';
import {isRecord} from '@/lib/utils';

interface BaseDefinition {
  /** Suffix of the share-link parameter `sankey-settings-<id>` (kept from v1 so old links keep working). */
  id: string;
  group: 'data' | 'flows' | 'nodes' | 'canvas';
  label: string;
  help: string;
}

type SettingDefinition = BaseDefinition &
  (
    | {type: 'boolean'; default: boolean}
    | {type: 'string'; default: string; placeholder?: string}
    | {type: 'number'; default: number; min?: number; max?: number}
    | {
        type: 'enum';
        default: string;
        options: readonly string[];
        labels?: Readonly<Record<string, string>>;
        /** v1 share links stored selects as an index into this list. Defaults to `options`. */
        v1Order?: readonly string[];
      }
  );

export const settingGroups = [
  {id: 'data', label: 'Data'},
  {id: 'flows', label: 'Flows'},
  {id: 'nodes', label: 'Nodes'},
  {id: 'canvas', label: 'Canvas'},
] as const;

export const settingDefinitions = {
  precision: {
    id: 'precision',
    group: 'data',
    label: 'Decimal places',
    help: 'Number of decimals shown for values.',
    type: 'number',
    default: 1,
    min: 0,
    max: 15,
  },
  hideZeros: {
    id: 'hidezeros',
    group: 'data',
    label: 'Hide trailing zeros',
    help: 'Show 100 instead of 100.0.',
    type: 'boolean',
    default: true,
  },
  separators: {
    id: 'separators',
    group: 'data',
    label: 'Thousands separators',
    help: 'Show 5,000,000 instead of 5000000.',
    type: 'boolean',
    default: false,
  },
  prefix: {
    id: 'prefix',
    group: 'data',
    label: 'Prefix',
    help: 'Text before every value, e.g. a currency symbol.',
    type: 'string',
    default: '',
    placeholder: '€',
  },
  suffix: {
    id: 'suffix',
    group: 'data',
    label: 'Suffix',
    help: 'Text after every value, e.g. a unit.',
    type: 'string',
    default: '',
    placeholder: ' USD',
  },
  hideNumbers: {
    id: 'hidenumbers',
    group: 'data',
    label: 'Hide numbers',
    help: 'Only show node names.',
    type: 'boolean',
    default: false,
  },
  valueMode: {
    id: 'value-mode',
    group: 'data',
    label: 'Show values as',
    help: 'Percentages are relative to the total flowing into the diagram.',
    type: 'enum',
    default: 'absolute',
    options: ['absolute', 'percent', 'both'],
    labels: {absolute: 'Absolute', percent: 'Percent', both: 'Both'},
  },
  colorScheme: {
    id: 'colorscheme',
    group: 'flows',
    label: 'Color scheme',
    help: 'Palette used for nodes and flows without an explicit color.',
    type: 'enum',
    default: 'default',
    options: paletteNames,
    v1Order: ['classic', 'accent', 'paired', 'set2', 'set3', 'cat10', 'pastel1', 'nested'],
  },
  flowColorMode: {
    id: 'flow-color-mode',
    group: 'flows',
    label: 'Flow colors',
    help: 'Tint flows from their source color towards their target color, or use just one of them.',
    type: 'enum',
    default: 'gradient',
    options: ['gradient', 'source', 'target'],
    labels: {gradient: 'Gradient', source: 'Source', target: 'Target'},
  },
  flowOpacity: {
    id: 'flow-opacity',
    group: 'flows',
    label: 'Flow opacity',
    help: '0 is transparent, 100 is opaque.',
    type: 'number',
    default: 50,
    min: 0,
    max: 100,
  },
  flowColorBasedOnFirstWord: {
    id: 'flow-color-based-on-first-word',
    group: 'flows',
    label: 'Color by first word',
    help: 'Nodes starting with the same word share a color.',
    type: 'boolean',
    default: false,
  },
  nodeUseColors: {
    id: 'node-use-colors',
    group: 'nodes',
    label: 'Colored nodes',
    help: 'Uncheck to draw all nodes in the text color of the canvas theme.',
    type: 'boolean',
    default: true,
  },
  nodeWidth: {
    id: 'node-width',
    group: 'nodes',
    label: 'Node width',
    help: 'Width of the vertical node bars in pixels.',
    type: 'number',
    default: 10,
    min: 0,
  },
  nodeTextBackgroundOpacity: {
    id: 'node-text-background-opacity',
    group: 'nodes',
    label: 'Label background opacity',
    help: 'Opacity of the box behind node labels.',
    type: 'number',
    default: 0,
    min: 0,
    max: 100,
  },
  nodeTextPlacement: {
    id: 'node-text-placement',
    group: 'nodes',
    label: 'Label placement',
    help: 'Inside keeps labels within the diagram, outside moves those of the first and last column beyond it, above puts them over their node.',
    type: 'enum',
    default: 'outside',
    options: ['inside', 'outside', 'above'],
    labels: {inside: 'Inside', outside: 'Outside', above: 'Above'},
  },
  sortNodesByLineNumber: {
    id: 'sort-nodes-by-linenumber',
    group: 'nodes',
    label: 'Sort by line number',
    help: 'Order nodes in each column like they first appear in the input, instead of minimizing crossings.',
    type: 'boolean',
    default: false,
  },
  canvasTheme: {
    id: 'canvas-theme',
    group: 'canvas',
    label: 'Theme',
    help: 'Background and text colors of the diagram, independent of the site theme.',
    type: 'enum',
    default: 'light',
    options: ['light', 'dark'],
    labels: {light: 'Light', dark: 'Dark'},
  },
  transparentBackground: {
    id: 'transparent-background',
    group: 'canvas',
    label: 'Transparent background',
    help: 'Export without a background color.',
    type: 'boolean',
    default: false,
  },
  canvasWidth: {
    id: 'canvas-width',
    group: 'canvas',
    label: 'Canvas width',
    help: 'Diagram width in pixels.',
    type: 'number',
    default: 1920,
    min: 200,
    max: 10_000,
  },
  canvasHeight: {
    id: 'canvas-height',
    group: 'canvas',
    label: 'Canvas height',
    help: 'Diagram height in pixels.',
    type: 'number',
    default: 1080,
    min: 200,
    max: 10_000,
  },
  fontSize: {
    id: 'font-size',
    group: 'nodes',
    label: 'Font size',
    help: 'Size of labels in pixels.',
    type: 'number',
    default: 20,
    min: 6,
  },
  disableWatermark: {
    id: 'disable-watermark',
    group: 'canvas',
    label: 'Hide watermark',
    help: 'Remove the SankeyDiagram.net watermark.',
    type: 'boolean',
    default: false,
  },
} as const satisfies Record<string, SettingDefinition>;

type Definitions = typeof settingDefinitions;

export type SettingKey = keyof Definitions;

type SettingValue<D> = D extends {type: 'enum'; options: readonly (infer O)[]}
  ? O
  : D extends {type: 'number'}
    ? number
    : D extends {type: 'boolean'}
      ? boolean
      : string;

export type SankeySettings = {[K in SettingKey]: SettingValue<Definitions[K]>};

export const settingKeys = Object.keys(settingDefinitions) as SettingKey[];

export const defaultSettings = Object.fromEntries(
  settingKeys.map((key) => [key, settingDefinitions[key].default]),
) as SankeySettings;

export function settingDefinition(key: SettingKey): SettingDefinition {
  return settingDefinitions[key];
}

export const SETTING_PARAM_PREFIX = 'sankey-settings-';

/**
 * Turns an untrusted value (URL string or parsed JSON) into a valid value for the setting:
 * numbers are rounded and clamped, enums accept their name or a v1 index.
 * Returns undefined when nothing sensible can be made of it.
 */
export function coerceSetting<K extends SettingKey>(
  key: K,
  raw: unknown,
): SankeySettings[K] | undefined {
  const definition = settingDefinition(key);
  const value = coerce(definition, raw);
  return value as SankeySettings[K] | undefined;
}

function coerce(
  definition: SettingDefinition,
  raw: unknown,
): string | number | boolean | undefined {
  switch (definition.type) {
    case 'boolean':
      if (raw === true || raw === 'true') return true;
      if (raw === false || raw === 'false') return false;
      return undefined;
    case 'string':
      return typeof raw === 'string' ? raw : undefined;
    case 'number': {
      const number = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
      if (typeof number !== 'number' || !Number.isFinite(number)) return undefined;
      const {min = -Infinity, max = Infinity} = definition;
      return Math.min(max, Math.max(min, Math.round(number)));
    }
    case 'enum': {
      if (typeof raw === 'string' && definition.options.includes(raw)) return raw;
      const index = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : raw;
      return typeof index === 'number'
        ? (definition.v1Order ?? definition.options)[index]
        : undefined;
    }
  }
}

/** Keeps only the valid entries of an untrusted `{settingKey: value}` object. */
export function sanitizeSettings(raw: unknown): Partial<SankeySettings> {
  const settings: Partial<SankeySettings> = {};
  if (!isRecord(raw)) return settings;
  for (const key of settingKeys) {
    const value = coerceSetting(key, raw[key]);
    if (value !== undefined) Object.assign(settings, {[key]: value});
  }
  return settings;
}

export function nonDefaultSettings(settings: Partial<SankeySettings>): Partial<SankeySettings> {
  const changed: Partial<SankeySettings> = {};
  for (const key of settingKeys) {
    const value = settings[key];
    if (value !== undefined && value !== defaultSettings[key])
      Object.assign(changed, {[key]: value});
  }
  return changed;
}

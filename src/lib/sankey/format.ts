import type {Flow} from '@/lib/sankey/parser';
import type {SankeySettings} from '@/lib/sankey/settings';

export type ValueFormatSettings = Pick<
  SankeySettings,
  'precision' | 'hideZeros' | 'separators' | 'prefix' | 'suffix' | 'hideNumbers' | 'valueMode'
>;

/** Output is always formatted as `en-US`, so a diagram looks the same for everyone and in exports. */
const LOCALE = 'en-US';

/** Intl prints -0 as "-0". */
const unsigned = (value: number) => value + 0;

const formatters = new Map<string, Intl.NumberFormat>();

function numberFormat(
  style: 'decimal' | 'percent',
  {precision, hideZeros, separators}: ValueFormatSettings,
): Intl.NumberFormat {
  const key = [style, precision, hideZeros, separators].join('|');
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(LOCALE, {
      style,
      minimumFractionDigits: hideZeros ? 0 : precision,
      maximumFractionDigits: precision,
      useGrouping: separators,
    });
    formatters.set(key, formatter);
  }
  return formatter;
}

/** `value` as a share of `total`, with the precision of the settings. */
export function formatPercent(value: number, total: number, settings: ValueFormatSettings): string {
  return numberFormat('percent', settings).format(total > 0 ? unsigned(value / total) : 0);
}

/**
 * Formats a node or flow value for display. Percentages are shares of `total`
 * (see `diagramTotal`) and use the same precision as absolute values.
 */
export function formatValue(value: number, settings: ValueFormatSettings, total: number): string {
  if (settings.hideNumbers) return '';
  const absolute = `${settings.prefix}${numberFormat('decimal', settings).format(unsigned(value))}${settings.suffix}`;
  const percent = formatPercent(value, total, settings);
  if (settings.valueMode === 'percent') return percent;
  return settings.valueMode === 'both' ? `${absolute} (${percent})` : absolute;
}

/**
 * What 100% stands for: the sum of everything leaving nodes without incoming flows,
 * or the largest node value if there are no such nodes.
 */
export function diagramTotal(flows: readonly Flow[]): number {
  const inflow = new Map<string, number>();
  const outflow = new Map<string, number>();
  for (const {source, target, value} of flows) {
    if (value <= 0) continue;
    outflow.set(source, (outflow.get(source) ?? 0) + value);
    inflow.set(target, (inflow.get(target) ?? 0) + value);
  }

  let fromRoots = 0;
  for (const [name, value] of outflow) {
    if (!inflow.has(name)) fromRoots += value;
  }
  return fromRoots > 0 ? fromRoots : Math.max(0, ...inflow.values(), ...outflow.values());
}

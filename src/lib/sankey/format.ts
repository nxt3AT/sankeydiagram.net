import type {Flow} from '@/lib/sankey/parser';
import type {SankeySettings} from '@/lib/sankey/settings';

export type ValueFormatSettings = Pick<
  SankeySettings,
  'precision' | 'hideZeros' | 'separators' | 'prefix' | 'suffix' | 'hideNumbers' | 'valueMode'
>;

const formatters = new Map<string, Intl.NumberFormat>();

function numberFormat(
  locale: string,
  style: 'decimal' | 'percent',
  {precision, hideZeros, separators}: ValueFormatSettings,
): Intl.NumberFormat {
  const key = [locale, style, precision, hideZeros, separators].join('|');
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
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
export function formatPercent(
  value: number,
  total: number,
  settings: ValueFormatSettings,
  locale: string,
): string {
  return numberFormat(locale, 'percent', settings).format(total > 0 ? value / total : 0);
}

/**
 * Formats a node or flow value for display. Percentages are shares of `total`
 * (see `diagramTotal`) and use the same precision as absolute values.
 */
export function formatValue(
  value: number,
  settings: ValueFormatSettings,
  total: number,
  locale: string,
): string {
  if (settings.hideNumbers) return '';
  const absolute = `${settings.prefix}${numberFormat(locale, 'decimal', settings).format(value)}${settings.suffix}`;
  const percent = formatPercent(value, total, settings, locale);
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
    outflow.set(source, (outflow.get(source) ?? 0) + value);
    inflow.set(target, (inflow.get(target) ?? 0) + value);
  }

  let fromRoots = 0;
  for (const [name, value] of outflow) {
    if (!inflow.has(name)) fromRoots += value;
  }
  return fromRoots > 0 ? fromRoots : Math.max(0, ...inflow.values(), ...outflow.values());
}

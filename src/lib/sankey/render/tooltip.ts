import {formatPercent, formatValue} from '@/lib/sankey/format';
import type {ValueFormatSettings} from '@/lib/sankey/format';
import type {Focus} from '@/lib/sankey/render/focus';
import type {Scene} from '@/lib/sankey/render/scene';

export interface Tooltip {
  title: string;
  lines: string[];
}

/** What to tell about a hovered node or flow; numbers are always shown, whatever the diagram hides. */
export function describeTarget(
  scene: Scene,
  {target, links}: Focus,
  settings: ValueFormatSettings,
): Tooltip {
  const shown = {...settings, hideNumbers: false, valueMode: 'absolute' as const};
  const amount = (value: number) => formatValue(value, shown, scene.total);
  const percent = (value: number, of: number) => formatPercent(value, of, shown);

  if ('link' in target) {
    const link = scene.links[target.link];
    const source = scene.nodes[link.source];
    const {name} = scene.nodes[link.target];
    let value = 0;
    for (const index of links) value += scene.links[index].value;
    return {
      title: `${source.name} → ${name}`,
      lines: [
        amount(value),
        `${percent(value, scene.total)} of total`,
        `${percent(value, source.outflow)} of ${source.name}`,
      ],
    };
  }
  const node = scene.nodes[target.node];
  const lines = [amount(node.value), `${percent(node.value, scene.total)} of total`];
  if (node.inflow > 0 && node.outflow > 0 && node.inflow !== node.outflow) {
    lines.push(`In ${amount(node.inflow)}, out ${amount(node.outflow)}`);
  }
  return {title: node.name, lines};
}

import type {Flow} from '@/lib/sankey/parser';
import {buildLayers} from '@/lib/sankey/layout/graph';
import {orderColumns} from '@/lib/sankey/layout/order';
import {placeNodes} from '@/lib/sankey/layout/place';
import type {LayoutOptions, SankeyLayout} from '@/lib/sankey/layout/types';

export {placeLayout} from '@/lib/sankey/layout/place-links';
export type * from '@/lib/sankey/layout/types';

/**
 * The expensive half of the layout: columns, node order, node sizes and positions. Pure and deterministic.
 * Apply manual node positions to the result with `placeLayout`.
 */
export function layoutSankey(flows: readonly Flow[], options: LayoutOptions): SankeyLayout {
  if (flows.length === 0) return {nodes: [], links: [], nodeWidth: options.nodeWidth};
  const graph = buildLayers(flows);
  orderColumns(graph, options.sortByLine);
  return placeNodes(graph, options);
}

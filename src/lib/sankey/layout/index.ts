import type {Flow} from '@/lib/sankey/parser';
import {buildLayers} from '@/lib/sankey/layout/graph';
import {orderColumns} from '@/lib/sankey/layout/order';
import {placeNodes} from '@/lib/sankey/layout/place';
import type {LayerGraph} from '@/lib/sankey/layout/graph';
import type {LayoutOptions, SankeyLayout} from '@/lib/sankey/layout/types';

export {buildLayers} from '@/lib/sankey/layout/graph';
export type {LayerGraph} from '@/lib/sankey/layout/graph';
export {placeLayout} from '@/lib/sankey/layout/place-links';
export type * from '@/lib/sankey/layout/types';

/**
 * The expensive half of the layout: columns, node order, node sizes and positions. Pure and deterministic.
 * Apply manual node positions to the result with `placeLayout`.
 */
export function layoutSankey(
  flows: readonly Flow[],
  options: LayoutOptions,
  graph: LayerGraph = buildLayers(flows),
): SankeyLayout {
  if (graph.links.length === 0) return {nodes: [], links: [], nodeWidth: options.nodeWidth};
  orderColumns(graph, options.sortByLine);
  return placeNodes(graph, options);
}

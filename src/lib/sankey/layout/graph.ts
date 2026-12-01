import type {Flow} from '@/lib/sankey/parser';

/** A real node or a dummy that reserves space for a link skipping a column. */
export interface LayerNode {
  /** Index in `LayerGraph.nodes` for real nodes, -1 for dummies. */
  id: number;
  column: number;
  /** Value the node bar has to represent. */
  size: number;
  /** Position within the column. */
  order: number;
  /** Center of the node as a fraction of the column's total size, used to order columns. */
  fraction: number;
  /** Top edge in pixels. */
  y: number;
  line: number;
  ins: LayerEdge[];
  outs: LayerEdge[];
}

/** An edge between two neighboring columns. */
export interface LayerEdge {
  from: LayerNode;
  to: LayerNode;
  value: number;
}

export interface LayerLink {
  flow: Flow;
  /** Index of the flow in the parsed input. */
  index: number;
  source: LayerNode;
  target: LayerNode;
  /** Runs against the left-to-right direction and is not part of the layered edges. */
  back: boolean;
  dummies: LayerNode[];
}

export interface LayerGraph {
  nodes: LayerNode[];
  names: string[];
  links: LayerLink[];
  columns: LayerNode[][];
  inflow: number[];
  outflow: number[];
}

/** Layered graphs of up to this many nodes, dummies included, get the full effort of the layout heuristics. */
const FULL_EFFORT_NODES = 3000;

/** Share of the full effort the heuristics may spend, so that layouts of huge graphs stay interactive. */
export function effortOf(columns: LayerNode[][]): number {
  const size = columns.reduce((sum, column) => sum + column.length, 0);
  return Math.min(1, FULL_EFFORT_NODES / size);
}

/**
 * Layers a flow network: breaks cycles, assigns columns and adds dummy nodes for long links.
 * Flows without a value are left out, and so are nodes that only have such flows.
 */
export function buildLayers(allFlows: readonly Flow[]): LayerGraph {
  const flows = allFlows.map((flow, index) => ({flow, index})).filter(({flow}) => flow.value > 0);
  const ids = new Map<string, number>();
  const names: string[] = [];
  const lines: number[] = [];
  const idOf = (name: string, line: number) => {
    let id = ids.get(name);
    if (id === undefined) {
      id = names.length;
      ids.set(name, id);
      names.push(name);
      lines.push(line);
    }
    return id;
  };
  const ends = flows.map(({flow}) => [idOf(flow.source, flow.line), idOf(flow.target, flow.line)]);

  const nodeCount = names.length;
  const back = findBackEdges(nodeCount, ends);
  const column = assignColumns(nodeCount, ends, back);

  const inflow = filled(nodeCount, 0);
  const outflow = filled(nodeCount, 0);
  flows.forEach(({flow}, k) => {
    outflow[ends[k][0]] += flow.value;
    inflow[ends[k][1]] += flow.value;
  });

  const columnCount = Math.max(-1, ...column) + 1;
  const columns: LayerNode[][] = Array.from({length: columnCount}, () => []);
  const nodes = names.map((_, id): LayerNode => {
    const node = layerNode(id, column[id], Math.max(inflow[id], outflow[id]), lines[id]);
    columns[column[id]].push(node);
    return node;
  });

  const links = flows.map(({flow, index}, k): LayerLink => {
    const source = nodes[ends[k][0]];
    const target = nodes[ends[k][1]];
    const dummies: LayerNode[] = [];
    if (!back[k]) {
      let previous = source;
      for (let c = source.column + 1; c < target.column; c++) {
        const dummy = layerNode(-1, c, flow.value, flow.line);
        dummies.push(dummy);
        columns[c].push(dummy);
        connect(previous, dummy, flow.value);
        previous = dummy;
      }
      connect(previous, target, flow.value);
    }
    return {flow, index, source, target, back: back[k], dummies};
  });

  return {nodes, names, links, columns, inflow, outflow};
}

function filled<T>(length: number, value: T): T[] {
  return Array.from({length}, () => value);
}

function connect(from: LayerNode, to: LayerNode, value: number) {
  const edge = {from, to, value};
  from.outs.push(edge);
  to.ins.push(edge);
}

function layerNode(id: number, column: number, size: number, line: number): LayerNode {
  return {id, column, size, order: 0, fraction: 0, y: 0, line, ins: [], outs: []};
}

/** Depth-first search from the roots in input order; edges closing a cycle are the back edges. */
function findBackEdges(nodeCount: number, ends: number[][]): boolean[] {
  const outgoing: number[][] = Array.from({length: nodeCount}, () => []);
  const hasIncoming = filled(nodeCount, false);
  ends.forEach(([source, target], index) => {
    outgoing[source].push(index);
    hasIncoming[target] = true;
  });

  const back = ends.map(() => false);
  const state = filled<'new' | 'open' | 'done'>(nodeCount, 'new');
  const cursor = filled(nodeCount, 0);
  const starts = [...outgoing.keys()].toSorted(
    (a, b) => Number(hasIncoming[a]) - Number(hasIncoming[b]),
  );

  for (const start of starts) {
    if (state[start] !== 'new') continue;
    const stack = [start];
    state[start] = 'open';
    while (stack.length > 0) {
      const node = stack[stack.length - 1];
      const edge = outgoing[node][cursor[node]++];
      if (edge === undefined) {
        state[node] = 'done';
        stack.pop();
        continue;
      }
      const target = ends[edge][1];
      if (state[target] === 'open') back[edge] = true;
      else if (state[target] === 'new') {
        state[target] = 'open';
        stack.push(target);
      }
    }
  }
  return back;
}

/** Longest path layering; roots move right up to their nearest target to keep their links short. */
function assignColumns(nodeCount: number, ends: number[][], back: boolean[]): number[] {
  const outgoing: number[][] = Array.from({length: nodeCount}, () => []);
  const missing = filled(nodeCount, 0);
  ends.forEach(([source, target], index) => {
    if (back[index]) return;
    outgoing[source].push(target);
    missing[target]++;
  });

  const column = filled(nodeCount, 0);
  const queue = [...missing.keys()].filter((node) => missing[node] === 0);
  const roots = [...queue];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    for (const target of outgoing[node]) {
      column[target] = Math.max(column[target], column[node] + 1);
      if (--missing[target] === 0) queue.push(target);
    }
  }

  for (const root of roots) {
    if (outgoing[root].length > 0) {
      column[root] = Math.min(...outgoing[root].map((target) => column[target])) - 1;
    }
  }
  return column;
}

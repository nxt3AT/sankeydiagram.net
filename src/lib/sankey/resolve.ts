export interface DraftFlow {
  source: string;
  target: string;
  amount: number | 'auto' | 'fill';
}

/**
 * Computes the value of every flow.
 * - `auto` (`[?]`): what the target still needs, i.e. its outgoing flows minus its incoming flows that
 *   have a fixed value. Several `[?]` flows into one target split that need evenly (listed in
 *   `sharedTarget`), so the result does not depend on the order of the lines.
 * - `fill`: what is left of the source's incoming flows after its other outgoing flows.
 * Both are never negative and may depend on each other. Flows that are part of a dependency cycle
 * resolve to 0 and are reported in `circular`; flows that merely depend on one see it as 0.
 */
export function resolveAmounts(drafts: readonly DraftFlow[]): {
  values: number[];
  circular: Set<number>;
  sharedTarget: Set<number>;
} {
  const count = drafts.length;
  const outgoing = groupBy(drafts, (draft) => draft.source);
  const incoming = groupBy(drafts, (draft) => draft.target);

  // Every target of `[?]` flows has one need (a vertex after the flows) that all of them split.
  const needNodes: string[] = [];
  const needAutos: number[] = [];
  const needOfFlow: number[] = [];
  const needByNode = new Map<string, number>();
  drafts.forEach(({amount, target}, index) => {
    if (amount !== 'auto') return;
    let need = needByNode.get(target);
    if (need === undefined) {
      need = needNodes.push(target) - 1;
      needAutos.push(0);
      needByNode.set(target, need);
    }
    needAutos[need]++;
    needOfFlow[index] = count + need;
  });

  const isUnknown = (index: number) => typeof drafts[index].amount !== 'number';
  const unknown = (indexes: number[] = []) => indexes.filter(isUnknown);
  const sum = (indexes: number[] = [], skip = -1) =>
    indexes.reduce((total, index) => (index === skip ? total : total + values[index]), 0);

  /** The vertices whose values `vertex` is computed from. */
  function dependencies(vertex: number): number[] {
    if (vertex >= count) {
      const node = needNodes[vertex - count];
      const fills = unknown(incoming.get(node)).filter((index) => drafts[index].amount === 'fill');
      return [...unknown(outgoing.get(node)), ...fills];
    }
    const {amount, source} = drafts[vertex];
    if (amount === 'auto') return [needOfFlow[vertex]];
    if (amount === 'fill') {
      return [...unknown(incoming.get(source)), ...unknown(outgoing.get(source))].filter(
        (index) => index !== vertex,
      );
    }
    return [];
  }

  function compute(vertex: number): number {
    if (vertex >= count) {
      const node = needNodes[vertex - count];
      const fixedIn = incoming.get(node)?.filter((index) => drafts[index].amount !== 'auto');
      return Math.max(0, sum(outgoing.get(node)) - sum(fixedIn));
    }
    const {amount, source} = drafts[vertex];
    if (amount === 'auto')
      return values[needOfFlow[vertex]] / needAutos[needOfFlow[vertex] - count];
    if (amount === 'fill') {
      return Math.max(0, sum(incoming.get(source)) - sum(outgoing.get(source), vertex));
    }
    return amount;
  }

  const values = [
    ...drafts.map((draft) => (typeof draft.amount === 'number' ? draft.amount : 0)),
    ...needNodes.map(() => 0),
  ];
  const circular = new Set<number>();
  const cyclicNeeds = new Set<number>();

  // Tarjan's strongly connected components, iterative so that chains of any length work. A component
  // is complete only after everything it depends on, so every value is known when it is computed;
  // components of several vertices are the cycles.
  const dependsOn = values.map((_, vertex) => dependencies(vertex));
  const order = Array.from({length: values.length}, () => -1);
  const lowest: number[] = [];
  const open: number[] = [];
  const done: boolean[] = [];
  let visited = 0;
  const enter = (vertex: number) => {
    order[vertex] = lowest[vertex] = visited++;
    open.push(vertex);
  };
  for (let root = 0; root < values.length; root++) {
    if (order[root] !== -1) continue;
    enter(root);
    const path = [{vertex: root, next: 0}];
    while (path.length > 0) {
      const step = path[path.length - 1];
      const {vertex} = step;
      if (step.next < dependsOn[vertex].length) {
        const dependency = dependsOn[vertex][step.next++];
        if (order[dependency] === -1) {
          enter(dependency);
          path.push({vertex: dependency, next: 0});
        } else if (!done[dependency]) {
          lowest[vertex] = Math.min(lowest[vertex], order[dependency]);
        }
        continue;
      }

      path.pop();
      if (path.length > 0) {
        const parent = path[path.length - 1].vertex;
        lowest[parent] = Math.min(lowest[parent], lowest[vertex]);
      }
      if (lowest[vertex] !== order[vertex]) continue;
      const component = open.splice(open.lastIndexOf(vertex));
      for (const member of component) done[member] = true;
      if (component.length === 1) {
        values[vertex] = compute(vertex);
      } else {
        for (const member of component) {
          values[member] = 0;
          if (member < count) circular.add(member);
          else cyclicNeeds.add(member);
        }
      }
    }
  }
  // What a target caught in a cycle needs is unknown to all of its `[?]` flows, also to those nothing depends on.
  needOfFlow.forEach((need, index) => {
    if (cyclicNeeds.has(need)) circular.add(index);
  });

  return {
    values: values.slice(0, count),
    circular,
    sharedTarget: new Set(
      drafts.flatMap(({amount}, index) =>
        amount === 'auto' && needAutos[needOfFlow[index] - count] > 1 ? [index] : [],
      ),
    ),
  };
}

function groupBy(drafts: readonly DraftFlow[], key: (draft: DraftFlow) => string) {
  const groups = new Map<string, number[]>();
  drafts.forEach((draft, index) => {
    const group = groups.get(key(draft));
    if (group) group.push(index);
    else groups.set(key(draft), [index]);
  });
  return groups;
}

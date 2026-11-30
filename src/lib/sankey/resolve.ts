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
 * Both are never negative and may depend on each other; flows that depend on themselves count as 0
 * while they are being resolved and are reported in `circular`.
 */
export function resolveAmounts(drafts: readonly DraftFlow[]): {
  values: number[];
  circular: number[];
  sharedTarget: number[];
} {
  const outgoing = groupBy(drafts, (draft) => draft.source);
  const incoming = groupBy(drafts, (draft) => draft.target);
  const isAuto = (index: number) => drafts[index].amount === 'auto';
  const values = drafts.map((draft) =>
    typeof draft.amount === 'number' ? draft.amount : undefined,
  );
  const resolving = new Set<number>();
  const circular = new Set<number>();

  function valueOf(index: number): number {
    const known = values[index];
    if (known !== undefined) return known;
    if (resolving.has(index)) {
      circular.add(index);
      return 0;
    }

    resolving.add(index);
    const {source, target} = drafts[index];
    const sum = (indexes: number[] = []) =>
      indexes.reduce((total, other) => (other === index ? total : total + valueOf(other)), 0);
    let value: number;
    if (isAuto(index)) {
      const flowsIn = incoming.get(target) ?? [];
      const autos = flowsIn.filter(isAuto);
      const need = sum(outgoing.get(target)) - sum(flowsIn.filter((other) => !isAuto(other)));
      value = Math.max(0, need) / autos.length;
    } else {
      value = Math.max(0, sum(incoming.get(source)) - sum(outgoing.get(source)));
    }
    resolving.delete(index);
    values[index] = value;
    return value;
  }

  return {
    values: drafts.map((_, index) => valueOf(index)),
    circular: [...circular],
    sharedTarget: drafts.flatMap((draft, index) =>
      isAuto(index) && (incoming.get(draft.target) ?? []).filter(isAuto).length > 1 ? [index] : [],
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

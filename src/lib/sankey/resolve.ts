export interface DraftFlow {
  source: string;
  target: string;
  amount: number | 'auto' | 'fill';
}

/**
 * Computes the value of every flow.
 * - `auto` (`[?]`): what the target still needs, i.e. its outgoing flows minus its other incoming flows.
 * - `fill`: what is left of the source's incoming flows after its other outgoing flows.
 * Both are never negative and may depend on each other; flows that depend on themselves count as 0
 * while they are being resolved and are reported in `circular`.
 */
export function resolveAmounts(drafts: readonly DraftFlow[]): {
  values: number[];
  circular: number[];
} {
  const outgoing = groupBy(drafts, (draft) => draft.source);
  const incoming = groupBy(drafts, (draft) => draft.target);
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
    const {source, target, amount} = drafts[index];
    const [gains, losses] =
      amount === 'auto'
        ? [outgoing.get(target), incoming.get(target)]
        : [incoming.get(source), outgoing.get(source)];
    const sum = (indexes: number[] = []) =>
      indexes.reduce((total, other) => (other === index ? total : total + valueOf(other)), 0);
    const value = Math.max(0, sum(gains) - sum(losses));
    resolving.delete(index);
    values[index] = value;
    return value;
  }

  return {values: drafts.map((_, index) => valueOf(index)), circular: [...circular]};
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

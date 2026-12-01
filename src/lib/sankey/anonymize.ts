import {MAX_AMOUNT, parseAmount} from '@/lib/sankey/expression';
import type {Amount} from '@/lib/sankey/expression';
import {readLine} from '@/lib/sankey/syntax';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** The smallest value is scaled to at least half of this many steps of its last decimal, so rounding moves it by 1% at most. */
const RESOLUTION = 100;

/** Unlike `toString()`, this also counts the decimals of values like 1e-7. */
function decimalsOf(value: number): number {
  const plain = value.toLocaleString('en-US', {useGrouping: false, maximumFractionDigits: 20});
  return plain.split('.')[1]?.length ?? 0;
}

/**
 * The power of ten the values have to grow by so that rounding to their own decimals keeps the
 * proportions: 1, 2 and 3 scaled by 0.5 would come out as 1, 1 and 2.
 */
function magnification(values: number[]): number {
  const smallest = values.reduce(
    (least, value) => (value > 0 ? Math.min(least, value * 10 ** decimalsOf(value)) : least),
    RESOLUTION,
  );
  const largest = values.reduce((most, value) => Math.max(most, value), 1);
  // The largest value must stay a readable amount after growing by up to twice the power of ten.
  const room = Math.floor(Math.log10(MAX_AMOUNT / 2 / largest));
  return 10 ** Math.max(0, Math.min(Math.ceil(Math.log10(RESOLUTION / smallest)), room));
}

/**
 * Replaces every node name by a random string of the same length and scales all values by one
 * random factor, so the diagram keeps its proportions. Comments and unreadable lines are dropped.
 */
export function anonymize(input: string, random: () => number = Math.random): string {
  const aliases = new Map<string, string>();
  const used = new Set<string>();
  const tokens = input.split('\n').map(readLine);
  const end = tokens.findIndex((token) => token.type === 'end');
  const lines = (end < 0 ? tokens : tokens.slice(0, end)).map((token) => ({
    token,
    amount: token.type === 'flow' ? parseAmount(token.amount) : undefined,
  }));
  const values = lines.flatMap(({amount}) => (amount?.type === 'number' ? [amount.value] : []));
  const factor = (0.5 + random() * 1.5) * magnification(values);

  function alias(name: string): string {
    const known = aliases.get(name);
    if (known !== undefined) return known;
    for (let attempt = 0; ; attempt++) {
      const length = name.length + Math.floor(attempt / 20);
      const candidate = Array.from(
        {length},
        () => ALPHABET[Math.floor(random() * ALPHABET.length)],
      );
      const anonymous = candidate.join('');
      if (!used.has(anonymous)) {
        used.add(anonymous);
        aliases.set(name, anonymous);
        return anonymous;
      }
    }
  }

  function scale(amount: Amount): string {
    if (amount.type !== 'number') return amount.type === 'auto' ? '?' : 'fill';
    return (amount.value * factor).toFixed(decimalsOf(amount.value));
  }

  return lines
    .flatMap(({token, amount}) => {
      if (token.type === 'node') return [`${alias(token.name)} [${token.color}]`];
      if (token.type !== 'flow' || !amount || amount.type === 'error') return [];
      const color = token.color ? ` [${token.color}]` : '';
      return [`${alias(token.source)} [${scale(amount)}] ${alias(token.target)}${color}`];
    })
    .join('\n');
}

import {parseAmount} from '@/lib/sankey/expression';
import {readLine} from '@/lib/sankey/syntax';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Replaces every node name by a random string of the same length and scales all values by one
 * random factor, so the diagram keeps its proportions. Comments and unreadable lines are dropped.
 */
export function anonymize(input: string, random: () => number = Math.random): string {
  const aliases = new Map<string, string>();
  const used = new Set<string>();
  const factor = 0.5 + random() * 1.5;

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

  function scale(raw: string): string {
    const amount = parseAmount(raw);
    if (amount.type !== 'number') return raw.trim().toLowerCase();
    return String(Number((amount.value * factor).toPrecision(6)));
  }

  const lines: string[] = [];
  for (const line of input.split('\n')) {
    const token = readLine(line);
    if (token.type === 'end') break;
    if (token.type === 'flow') {
      const color = token.color ? ` [${token.color}]` : '';
      lines.push(`${alias(token.source)} [${scale(token.amount)}] ${alias(token.target)}${color}`);
    } else if (token.type === 'node') {
      lines.push(`${alias(token.name)} [${token.color}]`);
    }
  }
  return lines.join('\n');
}

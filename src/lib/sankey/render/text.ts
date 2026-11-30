import {CHARS, REGULAR, SEMIBOLD} from '@/lib/sankey/render/text-metrics';

const SEMIBOLD_FROM = 500;

const advances = (widths: readonly number[]) =>
  new Map([...CHARS].map((char, i) => [char, widths[i] / 100]));
const regular = advances(REGULAR);
const semibold = advances(SEMIBOLD);

const AVERAGE_EM = 0.58;
const WIDE_EM = 1.02;
const WIDE_FROM = 0x2e80;

/** Estimated width in pixels of a line of text; deterministic, so server and client agree. */
export function textWidth(text: string, fontSize: number, weight = 400): number {
  const table = weight >= SEMIBOLD_FROM ? semibold : regular;
  let em = 0;
  for (const char of text) {
    em += table.get(char) ?? ((char.codePointAt(0) ?? 0) >= WIDE_FROM ? WIDE_EM : AVERAGE_EM);
  }
  return em * fontSize;
}

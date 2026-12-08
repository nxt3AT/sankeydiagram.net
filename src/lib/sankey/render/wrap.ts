import {textWidth} from '@/lib/sankey/render/text';

/** Absorbs rounding noise, so that a label measuring exactly the room it was given fits. */
const FIT_TOLERANCE = 0.01;

export interface WrappedLabel {
  /** The name broken at word boundaries; the value follows the last line. */
  lines: string[];
  /** Width of the widest line, including the value on the last one. */
  width: number;
}

const graphemes = new Intl.Segmenter('en', {granularity: 'grapheme'});

/** A word is cut after one of these when a cut there is not too early in the line. */
const SOFT_BREAKS = '_-/.';

/**
 * Cuts a word that is wider than `maxWidth` into pieces that fit, after a `_`, `-`, `/` or `.` where the
 * line is at least half full, else mid-word, never inside a grapheme (an emoji sequence, a letter with its
 * combining marks). Nothing is added or dropped, so the pieces join to the word.
 */
function breakWord(word: string, maxWidth: number, measure: (text: string) => number): string[] {
  const chars = Array.from(graphemes.segment(word), ({segment}) => segment);
  const pieces: string[] = [];
  let start = 0;
  while (start < chars.length) {
    let end = start + 1;
    while (end < chars.length && measure(chars.slice(start, end + 1).join('')) <= maxWidth) end++;
    if (end < chars.length) {
      for (let cut = end; cut > start; cut--) {
        if (
          SOFT_BREAKS.includes(chars[cut - 1]) &&
          measure(chars.slice(start, cut).join('')) >= maxWidth / 2
        ) {
          end = cut;
          break;
        }
      }
    }
    pieces.push(chars.slice(start, end).join(''));
    start = end;
  }
  return pieces;
}

/**
 * Breaks a label into lines no wider than `maxWidth`; the value stays on the last line. Lines break at
 * spaces, a single word wider than `maxWidth` is cut (see `breakWord`).
 */
export function wrapLabel(
  name: string,
  valueWidth: number,
  maxWidth: number,
  fontSize: number,
): WrappedLabel {
  const words = name.split(/\s+/).filter(Boolean);
  const measure = (text: string) => textWidth(text, fontSize, 600);
  const lines: string[] = [];
  let line = '';
  words.forEach((word, i) => {
    const extra = i === words.length - 1 ? valueWidth : 0;
    if (measure(word) > maxWidth + FIT_TOLERANCE) {
      if (line) lines.push(line);
      const pieces = breakWord(word, Math.max(maxWidth - extra, maxWidth / 2), measure);
      lines.push(...pieces.slice(0, -1));
      line = pieces.at(-1)!;
      return;
    }
    const candidate = line ? `${line} ${word}` : word;
    if (line && measure(candidate) + extra > maxWidth + FIT_TOLERANCE) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  });
  lines.push(line);

  const widths = lines.map((text, i) => measure(text) + (i === lines.length - 1 ? valueWidth : 0));
  return {lines, width: Math.max(...widths)};
}

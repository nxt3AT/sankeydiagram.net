import {textWidth} from '@/lib/sankey/render/text';

/** Absorbs rounding noise, so that a label measuring exactly the room it was given fits. */
const FIT_TOLERANCE = 0.01;

export interface WrappedLabel {
  /** The name broken at word boundaries; the value follows the last line. */
  lines: string[];
  /** Width of the widest line, including the value on the last one. */
  width: number;
}

/** Breaks a label into lines no wider than `maxWidth` where words allow it; the value stays on the last line. */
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

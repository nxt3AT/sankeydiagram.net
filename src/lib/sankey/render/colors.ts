import {colorKey, paletteColor} from '@/lib/sankey/palettes';
import type {PaletteName} from '@/lib/sankey/palettes';
import type {SankeySettings} from '@/lib/sankey/settings';

/**
 * How far a flow's gradient goes towards the target color. Flows keep the color of their source
 * and only lean towards where they go: a full blend on every flow makes a diagram restless.
 */
const GRADIENT_REACH = 0.4;

/**
 * One color per node name, handed out in order of first appearance so neighboring nodes differ.
 * Nodes with an explicit color keep it and do not use up a palette color.
 */
export function assignNodeColors(
  names: readonly string[],
  explicit: ReadonlyMap<string, string>,
  palette: PaletteName,
  byFirstWord: boolean,
): string[] {
  const indexes = new Map<string, number>();
  return names.map((name) => {
    const fixed = explicit.get(name);
    if (fixed) return fixed;
    const key = colorKey(name, byFirstWord);
    let index = indexes.get(key);
    if (index === undefined) {
      index = indexes.size;
      indexes.set(key, index);
    }
    return paletteColor(palette, index);
  });
}

/** What a link is filled with: a solid color, or a left-to-right blend between two colors. */
export type LinkPaint = {color: string} | {from: string; to: string};

export function linkPaint(
  explicit: string | undefined,
  source: string,
  target: string,
  mode: SankeySettings['flowColorMode'],
): LinkPaint {
  if (explicit) return {color: explicit};
  if (mode === 'source') return {color: source};
  if (mode === 'target') return {color: target};
  return source === target ? {color: source} : {from: source, to: target};
}

type Oklab = [lightness: number, a: number, b: number, alpha: number];

const toLinear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const fromLinear = (value: number) =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

function parseHex(color: string): Oklab | undefined {
  const digits = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(color)?.[1];
  if (!digits) return undefined;
  const full = digits.length <= 4 ? [...digits].map((digit) => digit + digit).join('') : digits;
  const byte = (i: number) => Number.parseInt(full.slice(i, i + 2), 16) / 255;
  const [r, g, b] = [0, 2, 4].map((i) => toLinear(byte(i)));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    full.length === 8 ? byte(6) : 1,
  ];
}

function toHex([lightness, a, b, alpha]: Oklab): string {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const channels = [
    fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
  const bytes = [...channels, alpha].map((value) =>
    Math.round(255 * Math.min(1, Math.max(0, value))),
  );
  if (bytes[3] === 255) bytes.pop();
  return `#${bytes.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * The two ends of a flow's gradient: `from`, and `from` blended towards `to` in OKLab, which keeps
 * the lightness even and invents no hue that belongs to neither color.
 */
export function gradientStops(from: string, to: string): string[] {
  const start = parseHex(from);
  const end = parseHex(to);
  if (!start || !end) return [from, to];
  const alpha = start[3] + (end[3] - start[3]) * GRADIENT_REACH;
  // Each color counts by its alpha, so a transparent one does not tint the blend.
  const mix = (i: number) =>
    alpha === 0
      ? start[i] + (end[i] - start[i]) * GRADIENT_REACH
      : (start[i] * start[3] * (1 - GRADIENT_REACH) + end[i] * end[3] * GRADIENT_REACH) / alpha;
  return [from, toHex([mix(0), mix(1), mix(2), alpha])];
}

import {colorKey, paletteColor} from '@/lib/sankey/palettes';
import type {PaletteName} from '@/lib/sankey/palettes';
import type {SankeySettings} from '@/lib/sankey/settings';

/** Colors in between the two ends of a gradient: sRGB blends of unrelated hues go grey in the middle. */
const MID_STOPS = [0.25, 0.5, 0.75];
/** Below this chroma a color has no meaningful hue, so the blend takes the other one. */
const MIN_HUE_CHROMA = 0.02;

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

type Oklch = [lightness: number, chroma: number, hue: number];

const toLinear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const fromLinear = (value: number) =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

function parseHex(color: string): [number, number, number] | undefined {
  const digits = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(color)?.[1];
  if (!digits) return undefined;
  const full = digits.length <= 4 ? [...digits].map((digit) => digit + digit).join('') : digits;
  const channel = (i: number) => toLinear(Number.parseInt(full.slice(i, i + 2), 16) / 255);
  return [channel(0), channel(2), channel(4)];
}

function toOklch([r, g, b]: [number, number, number]): Oklch {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(a, bb),
    Math.atan2(bb, a),
  ];
}

function toHex([lightness, chroma, hue]: Oklch): string {
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return `#${linear
    .map((value) => Math.round(255 * Math.min(1, Math.max(0, fromLinear(value)))))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}

/**
 * The colors of a gradient from `from` to `to`, evenly spaced: the two ends and some in-between ones
 * blended in OKLCH, so that the middle keeps the chroma of the ends instead of fading to grey.
 */
export function gradientStops(from: string, to: string): string[] {
  const start = parseHex(from);
  const end = parseHex(to);
  if (!start || !end) return [from, to];
  const [l1, c1, h1] = toOklch(start);
  const [l2, c2, h2] = toOklch(end);
  const hueFrom = c1 < MIN_HUE_CHROMA ? h2 : h1;
  const hueTo = c2 < MIN_HUE_CHROMA ? h1 : h2;
  const turn = ((((hueTo - hueFrom) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  const middle = MID_STOPS.map((t): string =>
    toHex([l1 + (l2 - l1) * t, c1 + (c2 - c1) * t, hueFrom + turn * t]),
  );
  return [from, ...middle, to];
}

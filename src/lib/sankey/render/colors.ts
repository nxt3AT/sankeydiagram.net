import {colorKey, paletteColor} from '@/lib/sankey/palettes';
import type {PaletteName} from '@/lib/sankey/palettes';
import type {SankeySettings} from '@/lib/sankey/settings';

/**
 * One colour per node name, handed out in order of first appearance so neighbouring nodes differ.
 * Nodes with an explicit colour keep it and do not use up a palette colour.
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

/** What a link is filled with: a solid colour, or a left-to-right blend between two colours. */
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

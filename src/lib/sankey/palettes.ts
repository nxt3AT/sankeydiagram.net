export const palettes = {
  default: [
    '#17becf',
    '#1f77b4',
    '#ff7f0e',
    '#2ca02c',
    '#d62728',
    '#9467bd',
    '#8c564b',
    '#e377c2',
    '#7f7f7f',
    '#bcbd22',
  ],
  accent: ['#7fc97f', '#beaed4', '#fdc086', '#ffff99', '#386cb0', '#f0027f', '#bf5b17', '#666666'],
  paired: [
    '#a6cee3',
    '#1f78b4',
    '#b2df8a',
    '#33a02c',
    '#fb9a99',
    '#e31a1c',
    '#fdbf6f',
    '#ff7f00',
    '#cab2d6',
    '#6a3d9a',
    '#ffff99',
    '#b15928',
  ],
  set2: ['#66c2a5', '#fc8d62', '#8da0cb', '#e78ac3', '#a6d854', '#ffd92f', '#e5c494', '#b3b3b3'],
  set3: [
    '#8dd3c7',
    '#ffffb3',
    '#bebada',
    '#fb8072',
    '#80b1d3',
    '#fdb462',
    '#b3de69',
    '#fccde5',
    '#d9d9d9',
    '#bc80bd',
    '#ccebc5',
    '#ffed6f',
  ],
  cat10: [
    '#1f77b4',
    '#ff7f0e',
    '#2ca02c',
    '#d62728',
    '#9467bd',
    '#8c564b',
    '#e377c2',
    '#7f7f7f',
    '#bcbd22',
    '#17becf',
  ],
  pastel1: [
    '#fbb4ae',
    '#b3cde3',
    '#ccebc5',
    '#decbe4',
    '#fed9a6',
    '#ffffcc',
    '#e5d8bd',
    '#fddaec',
    '#f2f2f2',
  ],
  nested: [
    '#3182bd',
    '#48d1cc',
    '#6baed6',
    '#9ecae1',
    '#c6dbef',
    '#e6550d',
    '#ff6347',
    '#fd8d3c',
    '#fdae6b',
    '#fdd0a2',
    '#31a354',
    '#74c476',
    '#a1d99b',
    '#637939',
    '#8ca252',
    '#c7e9c0',
    '#d6616b',
    '#e7969c',
    '#a55194',
    '#ce6dbd',
    '#de9ed6',
    '#9e9ac8',
    '#bcbddc',
    '#dadaeb',
    '#bd9e39',
    '#e7ba52',
    '#eeff00',
    '#b5cf6b',
    '#cedb9c',
    '#878787',
    '#969696',
    '#bdbdbd',
    '#d9d9d9',
  ],
} as const satisfies Record<string, readonly string[]>;

export type PaletteName = keyof typeof palettes;

export const paletteNames = Object.keys(palettes) as PaletteName[];

/** cyrb53 string hash; spreads similar names far apart, unlike a plain polynomial hash. */
function hash(text: string): number {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** Pure: the same key always maps to the same colour of a palette. */
export function paletteColor(palette: PaletteName, key: string): string {
  const colors = palettes[palette];
  return colors[hash(key) % colors.length];
}

/** The word a name is coloured by when "colour by first word" is enabled, else the whole name. */
export function colorKey(name: string, firstWordOnly: boolean): string {
  return firstWordOnly ? (/[\p{L}\p{N}_]+/u.exec(name)?.[0] ?? name) : name;
}

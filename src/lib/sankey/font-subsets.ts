export interface Subset {
  file: string;
  /** The `unicode-range` descriptor, as in the font's stylesheet. */
  range: string;
  codePoints: [first: number, last: number][];
}

function parseRange(range: string): Subset['codePoints'] {
  return range.split(',').map((part) => {
    const [first, last = first] = part.replace('U+', '').split('-');
    return [parseInt(first, 16), parseInt(last, 16)];
  });
}

/** The subsets a Fontsource stylesheet declares, each with the characters it covers. */
export function parseSubsets(css: string): Subset[] {
  return [
    ...css.matchAll(
      /url\(\.\/files\/([\w-]+-wght-normal\.woff2)\)[^}]*?unicode-range:\s*([^;]+);/g,
    ),
  ].map(([, file, range]) => ({file, range, codePoints: parseRange(range)}));
}

/** The subsets that hold at least one of the characters of `text`. */
export function subsetsFor(text: string, subsets: readonly Subset[]): Subset[] {
  const codes = new Set([...text].map((character) => character.codePointAt(0) ?? 0));
  return subsets.filter(({codePoints}) =>
    [...codes].some((code) => codePoints.some(([first, last]) => code >= first && code <= last)),
  );
}

export function fontFaceCss(range: string, data: string) {
  return `@font-face{font-family:'Geist Variable';font-weight:100 900;font-style:normal;src:url(${data}) format('woff2');unicode-range:${range}}`;
}

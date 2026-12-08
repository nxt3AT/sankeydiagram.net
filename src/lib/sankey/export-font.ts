import geistCss from '@fontsource-variable/geist/wght.css?raw';

const fontFiles = import.meta.glob<string>(
  '/node_modules/@fontsource-variable/geist/files/*-wght-normal.woff2',
  {query: '?url', import: 'default'},
);

interface Subset {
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

async function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result)));
    reader.addEventListener('error', () => reject(reader.error));
    reader.readAsDataURL(blob);
  });
}

const fontFaces = new Map<string, Promise<string>>();

function fontFace({file, range}: Subset): Promise<string> {
  let face = fontFaces.get(file);
  if (!face) {
    face = fontFiles[`/node_modules/@fontsource-variable/geist/files/${file}`]()
      .then((url) => fetch(url))
      .then((response) => {
        if (!response.ok) throw new Error(`Could not load ${file}: ${response.status}`);
        return response.blob();
      })
      .then(toDataUrl)
      .then(
        (data) =>
          `@font-face{font-family:'Geist Variable';font-weight:100 900;font-style:normal;src:url(${data}) format('woff2');unicode-range:${range}}`,
      );
    fontFaces.set(file, face);
    face.catch(() => fontFaces.delete(file));
  }
  return face;
}

/** `@font-face` rules that embed the given subsets; subsets that fail to load are left out, the rest still come along. */
export async function embedSubsets(subsets: readonly Subset[]): Promise<string> {
  const faces = await Promise.allSettled(subsets.map(fontFace));
  return faces.map((face) => (face.status === 'fulfilled' ? face.value : '')).join('');
}

/** Geist embedded for exactly the characters of `text`, so exports look like the preview anywhere. */
export function embeddedFontFaces(text: string): Promise<string> {
  return embedSubsets(subsetsFor(text, parseSubsets(geistCss)));
}

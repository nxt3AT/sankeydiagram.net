import geistCss from '@fontsource-variable/geist/wght.css?raw';
import {fontFaceCss, parseSubsets, subsetsFor} from '@/lib/sankey/font-subsets';
import type {Subset} from '@/lib/sankey/font-subsets';

const fontFiles = import.meta.glob<string>(
  '/node_modules/@fontsource-variable/geist/files/*-wght-normal.woff2',
  {query: '?url', import: 'default'},
);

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
      .then((data) => fontFaceCss(range, data));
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

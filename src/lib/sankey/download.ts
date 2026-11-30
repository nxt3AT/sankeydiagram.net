import fontUrl from '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const FILENAME = 'sankey-diagram';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result)));
    reader.addEventListener('error', () => reject(reader.error));
    reader.readAsDataURL(blob);
  });
}

let fontFace: Promise<string> | undefined;

/** The font the diagram is drawn in, as a self-contained `@font-face`, so exports look like the preview anywhere. */
function embeddedFontFace(): Promise<string> {
  fontFace ??= fetch(fontUrl)
    .then((response) => response.blob())
    .then(toDataUrl)
    .then(
      (data) =>
        `@font-face{font-family:'Geist Variable';font-weight:100 900;font-style:normal;src:url(${data}) format('woff2')}`,
    );
  fontFace.catch(() => (fontFace = undefined));
  return fontFace;
}

function viewBoxSize(svg: SVGSVGElement): {width: number; height: number} {
  const {width, height} = svg.viewBox.baseVal;
  return {width, height};
}

/** A standalone copy of the diagram: the drawing only, without interaction state, and with its font. */
async function standaloneSvg(svg: SVGSVGElement): Promise<string> {
  const copy = svg.cloneNode(true);
  if (!(copy instanceof SVGSVGElement)) throw new Error('Expected an <svg> element');
  for (const element of [copy, ...copy.querySelectorAll('*')]) {
    for (const name of element.getAttributeNames()) {
      if (name.startsWith('data-') || name === 'style' || name === 'class' || name === 'tabindex') {
        element.removeAttribute(name);
      }
    }
  }
  const {width, height} = viewBoxSize(svg);
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));

  const style = document.createElementNS(SVG_NAMESPACE, 'style');
  style.textContent = await embeddedFontFace().catch(() => '');
  copy.prepend(style);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(copy)}`;
}

export async function exportAsSVG(svg: SVGSVGElement): Promise<void> {
  const markup = await standaloneSvg(svg);
  downloadBlob(new Blob([markup], {type: 'image/svg+xml;charset=utf-8'}), `${FILENAME}.svg`);
}

async function renderPng(svg: SVGSVGElement, scale: number): Promise<Blob> {
  const {width, height} = viewBoxSize(svg);
  const pixels = {width: Math.round(width * scale), height: Math.round(height * scale)};
  const source = URL.createObjectURL(
    new Blob([await standaloneSvg(svg)], {type: 'image/svg+xml;charset=utf-8'}),
  );
  try {
    const image = new Image(pixels.width, pixels.height);
    image.src = source;
    await image.decode();

    const canvas = document.createElement('canvas');
    canvas.width = pixels.width;
    canvas.height = pixels.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get canvas 2D context');
    context.drawImage(image, 0, 0, pixels.width, pixels.height);

    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('Failed to create PNG');
    return png;
  } finally {
    URL.revokeObjectURL(source);
  }
}

/** Downloads the diagram as PNG, `scale` times the canvas size. */
export async function exportAsPNG(svg: SVGSVGElement, scale = 1): Promise<void> {
  downloadBlob(await renderPng(svg, scale), `${FILENAME}.png`);
}

/** Puts the diagram on the clipboard as PNG. */
export async function copyPNG(svg: SVGSVGElement, scale = 1): Promise<void> {
  await navigator.clipboard.write([new ClipboardItem({'image/png': renderPng(svg, scale)})]);
}

export function exportAsTextFile(input: string): void {
  downloadBlob(new Blob([input], {type: 'text/plain;charset=utf-8'}), `${FILENAME}.txt`);
}

import {embeddedFontFaces} from '@/lib/sankey/export-font';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const FILENAME = 'sankey-diagram';
/** Browsers give no signal that a download has started, so the object URL is kept around for a while. */
const REVOKE_DELAY_MS = 30_000;
/**
 * Pause before drawing an SVG image with embedded fonts: `decode()` resolving does not guarantee that
 * every browser has applied them, and no event signals it.
 */
const FONT_SETTLE_MS = 500;

/**
 * Largest PNG that is offered. Chrome and Firefox stop at 32767px per side and about 268M pixels; the
 * limits here keep headroom, as drawing the SVG at that size needs memory too.
 */
const MAX_PNG_SIDE = 16384;
const MAX_PNG_AREA = 100_000_000;

const PNG_TOO_LARGE = 'The image is too large for this browser, pick a smaller scale or canvas.';
const CLIPBOARD_UNAVAILABLE = 'Copying is not available in this browser.';

/** Whether a PNG of this many pixels should work in current desktop browsers. */
export const fitsPng = (width: number, height: number) =>
  width <= MAX_PNG_SIDE && height <= MAX_PNG_SIDE && width * height <= MAX_PNG_AREA;

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}

function viewBoxSize(svg: SVGSVGElement): {width: number; height: number} {
  const {width, height} = svg.viewBox.baseVal;
  return {width, height};
}

/** A standalone copy of the diagram: the drawing only, without interaction state, and with the fonts of its text. */
async function standaloneSvg(svg: SVGSVGElement): Promise<string> {
  const copy = svg.cloneNode(true);
  if (!(copy instanceof SVGSVGElement)) throw new Error('Expected an <svg> element');
  copy.querySelectorAll('[data-hit]').forEach((element) => element.remove());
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
  style.textContent = await embeddedFontFaces(svg.textContent ?? '').catch(() => '');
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
    await image.decode().catch(() => {
      throw new Error('The image could not be rendered.');
    });
    await new Promise((resolve) => setTimeout(resolve, FONT_SETTLE_MS));

    const canvas = document.createElement('canvas');
    canvas.width = pixels.width;
    canvas.height = pixels.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error(PNG_TOO_LARGE);
    context.drawImage(image, 0, 0, pixels.width, pixels.height);

    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error(PNG_TOO_LARGE);
    return png;
  } finally {
    URL.revokeObjectURL(source);
  }
}

/** The clipboard API is missing in insecure contexts and some webviews. */
export const hasClipboard = () => navigator.clipboard !== undefined;

export async function copyText(text: string): Promise<void> {
  if (!hasClipboard()) throw new Error(CLIPBOARD_UNAVAILABLE);
  await navigator.clipboard.writeText(text);
}

/** Downloads the diagram as PNG, `scale` times the canvas size. */
export async function exportAsPNG(svg: SVGSVGElement, scale = 1): Promise<void> {
  downloadBlob(await renderPng(svg, scale), `${FILENAME}.png`);
}

/** Puts the diagram on the clipboard as PNG. */
export async function copyPNG(svg: SVGSVGElement, scale = 1): Promise<void> {
  if (!hasClipboard()) throw new Error(CLIPBOARD_UNAVAILABLE);
  await navigator.clipboard.write([new ClipboardItem({'image/png': renderPng(svg, scale)})]);
}

export function exportAsTextFile(input: string): void {
  downloadBlob(new Blob([input], {type: 'text/plain;charset=utf-8'}), `${FILENAME}.txt`);
}

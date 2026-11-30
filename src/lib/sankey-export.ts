import {compressToEncodedURIComponent, decompressFromEncodedURIComponent} from 'lz-string';
import {DEFAULT_SETTINGS, SETTING_URL_KEYS} from '@/lib/sankey-types';
import type {SankeySettings} from '@/lib/sankey-types';

// ---------------------------------------------------------------------------
// File download helper
// ---------------------------------------------------------------------------

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// SVG serialization helper
// ---------------------------------------------------------------------------

function serializeSvg(svgElement: SVGSVGElement): string {
  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(svgElement);

  // Ensure the XML declaration and namespace are present
  if (!svgString.includes('xmlns')) {
    svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  return svgString;
}

// ---------------------------------------------------------------------------
// PNG export
// ---------------------------------------------------------------------------

export async function exportAsPNG(
  svgElement: SVGSVGElement,
  width: number,
  height: number,
): Promise<void> {
  const svgString = serializeSvg(svgElement);
  const blob = new Blob([svgString], {type: 'image/svg+xml;charset=utf-8'});
  const url = URL.createObjectURL(blob);

  const img = new Image();
  img.width = width;
  img.height = height;

  return new Promise((resolve, reject) => {
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Could not get canvas 2D context'));
        return;
      }

      // Fill with white background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob((pngBlob) => {
        URL.revokeObjectURL(url);
        if (pngBlob) {
          downloadBlob(pngBlob, 'sankey-diagram.png');
          resolve();
        } else {
          reject(new Error('Failed to create PNG blob'));
        }
      }, 'image/png');
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load SVG image'));
    };

    img.src = url;
  });
}

// ---------------------------------------------------------------------------
// SVG export
// ---------------------------------------------------------------------------

export function exportAsSVG(svgElement: SVGSVGElement): void {
  const svgString = serializeSvg(svgElement);
  const blob = new Blob([svgString], {type: 'image/svg+xml;charset=utf-8'});
  downloadBlob(blob, 'sankey-diagram.svg');
}

// ---------------------------------------------------------------------------
// Text file export
// ---------------------------------------------------------------------------

export function exportAsTextFile(inputText: string): void {
  const blob = new Blob([inputText], {type: 'text/plain;charset=utf-8'});
  downloadBlob(blob, 'sankey-diagram.txt');
}

// ---------------------------------------------------------------------------
// Share link generation
// ---------------------------------------------------------------------------

export function generateShareLink(inputText: string, settings: SankeySettings): string {
  const params = new URLSearchParams();

  // Compress content with lz-string
  const compressed = compressToEncodedURIComponent(inputText);
  params.set('content', compressed);

  // Add only non-default settings
  const settingKeys = Object.keys(SETTING_URL_KEYS) as (keyof SankeySettings)[];
  for (const key of settingKeys) {
    const currentValue = settings[key];
    const defaultValue = DEFAULT_SETTINGS[key];

    if (currentValue !== defaultValue) {
      const urlKey = SETTING_URL_KEYS[key];
      params.set(urlKey, String(currentValue));
    }
  }

  const baseUrl = window.location.origin + window.location.pathname;
  return `${baseUrl}?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Share link loading
// ---------------------------------------------------------------------------

export function loadFromShareLink(searchParams: URLSearchParams): {
  content: string | null;
  settings: Partial<SankeySettings>;
} {
  // Decompress content
  const compressed = searchParams.get('content');
  let content: string | null = null;
  if (compressed) {
    content = decompressFromEncodedURIComponent(compressed);
  }

  // Parse settings from URL params
  const settings: Partial<SankeySettings> = {};
  const urlToKey = new Map<string, keyof SankeySettings>();
  for (const [key, urlKey] of Object.entries(SETTING_URL_KEYS)) {
    urlToKey.set(urlKey, key as keyof SankeySettings);
  }

  for (const [urlParam, rawValue] of searchParams.entries()) {
    if (urlParam === 'content') continue;
    const settingKey = urlToKey.get(urlParam);
    if (!settingKey) continue;

    const defaultValue = DEFAULT_SETTINGS[settingKey];

    // Parse value based on the type of the default value
    if (typeof defaultValue === 'boolean') {
      (settings as Record<string, unknown>)[settingKey] = rawValue === 'true';
    } else if (typeof defaultValue === 'number') {
      const num = parseFloat(rawValue);
      if (!isNaN(num)) {
        (settings as Record<string, unknown>)[settingKey] = num;
      }
    } else {
      (settings as Record<string, unknown>)[settingKey] = rawValue;
    }
  }

  return {content, settings};
}

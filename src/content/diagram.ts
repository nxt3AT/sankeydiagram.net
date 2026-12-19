import {previewSettings} from '@/lib/sankey/render/preview';
import {defaultSettings} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';

/** Gallery cards fit the entire diagram. Articles keep the original aspect ratio with larger labels. */
export function staticSettings(settings?: Partial<SankeySettings>, preview = false) {
  const merged = {...defaultSettings, ...settings};
  if (preview) return {...merged, ...previewSettings};
  const canvasWidth = 1200;
  return {
    ...merged,
    canvasWidth,
    canvasHeight: Math.max(
      1,
      Math.round((canvasWidth * merged.canvasHeight) / Math.max(1, merged.canvasWidth)),
    ),
    fontSize: 18,
  };
}

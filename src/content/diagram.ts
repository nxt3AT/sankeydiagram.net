import {defaultSettings} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';

/** Keep the original aspect ratio, with labels large enough to read at article width. */
export function articleSettings(settings?: Partial<SankeySettings>) {
  const merged = {...defaultSettings, ...settings};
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

/** Fonts of the diagram. Geist is loaded by the site and embedded into exports; the rest is a safe fallback. */
export const FONT_FAMILY =
  "'Geist Variable', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export const themes = {
  /**
   * `muted` is the ink at 72% opacity: unlike a fixed grey it keeps its contrast over any ribbon.
   * `flowBoost` makes flows stronger on dark canvases, where the same opacity looks much dimmer.
   */
  light: {background: '#ffffff', ink: '#1b2130', muted: '#1b2130b8', flowBoost: 1},
  dark: {background: '#15181f', ink: '#eef1f6', muted: '#eef1f6b8', flowBoost: 1.4},
} as const;

export type ThemeName = keyof typeof themes;

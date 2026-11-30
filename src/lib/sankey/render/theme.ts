/** Fonts of the diagram. Geist is loaded by the site and embedded into exports; the rest is a safe fallback. */
export const FONT_FAMILY =
  "'Geist Variable', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export const themes = {
  /** `flowBoost` makes flows stronger on dark canvases, where the same opacity looks much dimmer. */
  light: {background: '#ffffff', ink: '#1b2130', muted: '#6b7487', flowBoost: 1},
  dark: {background: '#15181f', ink: '#eef1f6', muted: '#9aa3b5', flowBoost: 1.4},
} as const;

export type ThemeName = keyof typeof themes;

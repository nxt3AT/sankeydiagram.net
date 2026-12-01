export type ThemeMode = 'light' | 'dark' | 'auto';

/** The saved theme mode. Self-contained, because `THEME_INIT_SCRIPT` inlines its source. */
export function readTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem('theme');
    return stored === 'light' || stored === 'dark' ? stored : 'auto';
  } catch {
    return 'auto';
  }
}

export function saveTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem('theme', mode);
  } catch {
    // The choice still applies to this page view.
  }
}

/** Puts a theme mode on the page. Self-contained, because `THEME_INIT_SCRIPT` inlines its source. */
export function applyTheme(mode: ThemeMode): void {
  const dark =
    mode === 'dark' || (mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(dark ? 'dark' : 'light');
  root.style.colorScheme = dark ? 'dark' : 'light';
  if (mode === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', mode);
}

/** Runs before the first paint, so a saved dark theme does not flash light. */
export const THEME_INIT_SCRIPT = `(${applyTheme})((${readTheme})())`;

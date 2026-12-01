/** Phones, in either orientation (and windows as short as one); the one definition of a small screen. */
const SMALL_SCREEN = '(max-width: 39.99rem), (max-height: 30rem)';

export const isSmallScreen = () => window.matchMedia?.(SMALL_SCREEN).matches ?? false;

/** For `useSyncExternalStore`: calls `notify` when the screen starts or stops being small, e.g. on rotation. */
export function subscribeSmallScreen(notify: () => void) {
  const query = window.matchMedia(SMALL_SCREEN);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

/** Tablets and small laptops: not small, but too narrow for the desktop default canvas to stay legible. */
const MEDIUM_SCREEN = '(max-width: 79.99rem)';

export const isMediumScreen = () => window.matchMedia?.(MEDIUM_SCREEN).matches ?? false;

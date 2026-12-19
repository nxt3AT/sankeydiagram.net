import {createContext} from 'react';

export const PrerenderedPage = createContext<ReturnType<typeof capturePage>>(null);

/** Only static content is useful without React. Skip the editor skeleton and error pages. */
export function capturePage(doc: Document) {
  const home = doc.querySelector('main > [data-home-content]');
  const content = home ?? doc.querySelector('main > article')?.parentElement;
  if (!content) return null;

  return {path: doc.location.pathname, content, isHome: !!home, lang: doc.documentElement.lang};
}

/** Reuse the server markup without parsing HTML or inheriting React's event handlers. */
export function mountStaticContent(container: HTMLElement, content: Element) {
  const copy = container.ownerDocument.importNode(content, true);
  for (const button of copy.querySelectorAll('button')) button.disabled = true;
  container.replaceChildren(copy);
}

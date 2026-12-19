import {afterEach, describe, expect, it} from 'vitest';
import {capturePage, mountStaticContent} from '@/lib/prerendered-page';

afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('lang');
  history.replaceState(null, '', '/');
});

describe('prerendered page fallback', () => {
  it('keeps the original guide, diagrams and native links after React removes the main element', () => {
    history.replaceState(null, '', '/how-to/sankey-diagramm-erstellen#example');
    document.documentElement.lang = 'de';
    document.body.innerHTML = `
      <main>
        <article>
          <h1>Diagramm erstellen</h1>
          <img src="/images/diagrams/example.svg">
          <button>Copy</button>
        </article>
        <aside><a href="/?content=abc">Zum Generator</a></aside>
      </main>`;
    const page = capturePage(document);
    if (!page) throw new Error('Expected the guide to be captured');
    expect(page.path).toBe('/how-to/sankey-diagramm-erstellen');
    expect(page.lang).toBe('de');
    expect(page.isHome).toBe(false);
    document.body.replaceChildren();
    mountStaticContent(document.body, page.content);

    expect(document.querySelector('main article h1')?.textContent).toBe('Diagramm erstellen');
    expect(document.querySelector('img')?.getAttribute('src')).toBe('/images/diagrams/example.svg');
    expect(document.querySelector('aside a')?.getAttribute('href')).toBe('/?content=abc');
    expect(document.querySelector('button')?.disabled).toBe(true);
    expect(page.content.querySelector('button')?.disabled).toBe(false);
  });

  it('keeps the homepage guide without the editor loading skeleton', () => {
    document.body.innerHTML = `
      <main>
        <div role="status">Loading the editor</div>
        <div data-home-content><h1>Generator</h1></div>
      </main>`;
    const page = capturePage(document);
    expect(page?.isHome).toBe(true);
    expect(page?.content.textContent).toBe('Generator');
  });

  it('does not capture an error or missing page', () => {
    document.body.innerHTML = '<main><h1>Page not found</h1></main>';
    expect(capturePage(document)).toBeNull();
  });
});

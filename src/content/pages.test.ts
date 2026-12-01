import {describe, expect, it} from 'vitest';
import {allPagePaths, alternatesOf, labelFromSlug, navMenus, resolvePage} from '@/content/pages';
import {parentPaths, urlPathFromFile} from '@/content/paths';

function page(path: string) {
  const resolved = resolvePage(path);
  if (!resolved) throw new Error(`No page at ${path}`);
  return resolved;
}

describe('paths', () => {
  it('maps files to url paths', () => {
    expect(urlPathFromFile('how-to/create.mdx')).toBe('/how-to/create');
    expect(urlPathFromFile('how-to/index.mdx')).toBe('/how-to');
    expect(urlPathFromFile('index.mdx')).toBe('/');
  });

  it('lists the parent folders of a path', () => {
    expect(parentPaths('/a/b/c')).toEqual(['/a', '/a/b']);
    expect(parentPaths('/a')).toEqual([]);
  });
});

describe('resolvePage', () => {
  it('resolves a page file by its path', () => {
    const resolved = page('/how-to/create-a-sankey-diagram');
    expect(resolved.title).toBe('How to create a Sankey Diagram');
    expect(resolved.generated).toBe(false);
    expect(resolved.children).toEqual([]);
  });

  it('generates an index for a folder without an index file', () => {
    const section = page('/how-to');
    expect(section.generated).toBe(true);
    expect(section.title).toBe(labelFromSlug('how-to'));
    expect(section.children.length).toBeGreaterThan(0);
    expect(section.children.every((child) => child.path.startsWith('/how-to/'))).toBe(true);
  });

  it('orders section children by nav order, then title', () => {
    const {children} = page('/how-to');
    const ordered = children.filter((child) => child.nav).map((child) => child.nav?.order ?? 0);
    expect(ordered).toEqual(ordered.toSorted((a, b) => a - b));
    expect(children.slice(0, ordered.length).every((child) => child.nav)).toBe(true);
  });

  it('describes a generated index as a whole sentence within a snippet length', () => {
    const {description} = page('/how-to');
    expect(description).toContain('How To');
    expect(description.endsWith('.')).toBe(true);
    expect(description).not.toContain('…');
    expect(description.length).toBeLessThanOrEqual(155);
  });

  it('returns nothing for unknown paths', () => {
    expect(resolvePage('/nope')).toBeUndefined();
    expect(resolvePage('/how-to/nope')).toBeUndefined();
  });

  it('lists every page and section once', () => {
    const paths = allPagePaths();
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain('/how-to');
    expect(paths).toContain('/privacypolicy');
    expect(paths.every((path) => resolvePage(path))).toBe(true);
  });
});

describe('alternatesOf', () => {
  it('links translations in both directions', () => {
    const english = alternatesOf(page('/how-to/create-a-sankey-diagram'));
    const german = alternatesOf(page('/how-to/sankey-diagramm-erstellen'));
    expect(english).toEqual({
      en: '/how-to/create-a-sankey-diagram',
      de: '/how-to/sankey-diagramm-erstellen',
    });
    expect(german).toEqual(english);
  });

  it('only contains the page itself without translations', () => {
    expect(alternatesOf(page('/how-to/what-is-a-sankey-diagram'))).toEqual({
      en: '/how-to/what-is-a-sankey-diagram',
    });
  });

  it('is symmetric for every page', () => {
    for (const path of allPagePaths()) {
      for (const alternate of Object.values(alternatesOf(page(path)))) {
        expect(Object.values(alternatesOf(page(alternate)))).toContain(path);
      }
    }
  });
});

describe('navMenus', () => {
  it('has one menu per section with navigable pages', () => {
    expect(navMenus.map((menu) => menu.path)).toEqual(['/how-to']);
    expect(navMenus[0].label).toBe('How To');
  });

  it('lists only pages with a nav entry, ordered, with their language', () => {
    const [{items}] = navMenus;
    const german = items.find((item) => item.path === '/how-to/sankey-diagramm-erstellen');
    expect(german?.lang).toBe('de');
    expect(items.map((item) => item.path)).toEqual(
      page('/how-to')
        .children.filter((child) => child.nav)
        .map((child) => child.path),
    );
  });

  it('has a section index for every menu, listing its items', () => {
    for (const menu of navMenus) {
      const section = page(menu.path);
      const listed = new Set(section.children.map((child) => child.path));
      expect(menu.items.every((item) => listed.has(item.path))).toBe(true);
    }
  });

  it('lists every guide shown on the home page', () => {
    const guides = page('/how-to')
      .children.filter((child) => !child.noindex)
      .map((child) => child.path);
    expect(navMenus[0].items.map((item) => item.path).toSorted()).toEqual(guides.toSorted());
  });
});

import {describe, expect, it} from 'vitest';
import {
  allPagePaths,
  alternatesOf,
  byNewest,
  formatDate,
  labelFromSlug,
  navMenus,
  resolvePage,
  sectionOf,
} from '@/content/pages';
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
    // A whole sentence that fits a search snippet.
    expect(section.description).toContain('How To');
    expect(section.description.endsWith('.')).toBe(true);
    expect(section.description).not.toContain('…');
    expect(section.description.length).toBeLessThanOrEqual(155);
  });

  it('orders section children by nav order, then title', () => {
    const {children} = page('/how-to');
    const ordered = children.filter((child) => child.nav).map((child) => child.nav?.order ?? 0);
    expect(ordered).toEqual(ordered.toSorted((a, b) => a - b));
    expect(children.slice(0, ordered.length).every((child) => child.nav)).toBe(true);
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

describe('sectionOf', () => {
  it('is the folder a page lives in, generated or not', () => {
    expect(sectionOf(page('/how-to/create-a-sankey-diagram'))?.title).toBe('How To');
    expect(sectionOf(page('/blog/the-new-sankeydiagram-net'))?.path).toBe('/blog');
  });

  it('is nothing for top-level pages', () => {
    expect(sectionOf(page('/privacypolicy'))).toBeUndefined();
    expect(sectionOf(page('/blog'))).toBeUndefined();
  });
});

describe('formatDate', () => {
  it('formats in the language of the page, without a time zone shift', () => {
    expect(formatDate('2026-12-01')).toBe('Dec 1, 2026');
    expect(formatDate('2024-01-31')).toBe('Jan 31, 2024');
    expect(formatDate('2024-01-31', 'de')).toBe('31.01.2024');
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

function menuAt(path: string) {
  const found = navMenus.find((candidate) => candidate.path === path);
  if (!found) throw new Error(`No menu at ${path}`);
  return found;
}

describe('navMenus', () => {
  it('has one menu per section, with navigable pages first, then the latest-pages menus', () => {
    expect(navMenus.map((menu) => menu.path)).toEqual(['/how-to', '/blog']);
    expect(navMenus.map((menu) => menu.label)).toEqual(['How To', 'Blog']);
  });

  it('lists only pages with a nav entry, ordered, with their language; the section index lists the others too', () => {
    const items = menuAt('/how-to').items;
    const guides = page('/how-to').children;
    expect(items.find((item) => item.path === '/how-to/sankey-diagramm-erstellen')?.lang).toBe(
      'de',
    );
    expect(items.map((item) => item.path)).toEqual(
      guides.filter((guide) => guide.nav).map((guide) => guide.path),
    );
    expect(guides.map((guide) => guide.path)).toContain('/how-to/css-color-names-list-hex-code');
    expect(page('/how-to/css-color-names-list-hex-code').nav).toBeUndefined();
  });

  it('lists the newest pages of a `sort: newest` section, drafts included, without nav entries', () => {
    const {items} = menuAt('/blog');
    expect(items.length).toBeGreaterThan(0);
    expect(items.length).toBeLessThanOrEqual(5);
    expect(items.map((item) => item.path)).toContain('/blog/the-new-sankeydiagram-net');
    expect(items.map((item) => item.path)).toEqual(
      page('/blog')
        .children.slice(0, items.length)
        .map((child) => child.path),
    );
  });

  it('orders by published date, newest first, then title, with undated pages last', () => {
    const [post] = page('/blog').children;
    const titles = [
      {...post, title: 'B', published: '2026-01-01'},
      {...post, title: 'undated', published: undefined},
      {...post, title: 'newest', published: '2026-06-01'},
      {...post, title: 'A', published: '2026-01-01'},
    ]
      .toSorted(byNewest)
      .map(({title}) => title);
    expect(titles).toEqual(['newest', 'A', 'B', 'undated']);
  });

  it('gives every menu item a summary, and a date only where the menu is ordered by it', () => {
    for (const menu of navMenus) {
      for (const item of menu.items) expect(item.summary).not.toBe('');
    }
    expect(menuAt('/how-to').items.every((item) => item.published === undefined)).toBe(true);
    const dates = menuAt('/blog').items.map((item) => item.published);
    expect(dates.length).toBeGreaterThan(0);
    expect(dates.every((date) => date !== undefined)).toBe(true);
    expect(dates).toEqual(
      page('/blog')
        .children.slice(0, 5)
        .map((child) => child.published),
    );
  });
});

import {allPages} from 'content-collections';
import {parentPaths} from '@/content/paths';

/** Everything about a page except its body, which `ContentPageView` loads on demand. */
type PageMeta = (typeof allPages)[number];

export interface ContentPage extends PageMeta {
  /** True for the index of a folder without an `index.mdx`; it has no body. */
  generated: boolean;
  /** Pages below this path, shown as a list under the content. */
  children: PageMeta[];
}

export function labelFromSlug(slug: string) {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

const pagesByPath = new Map(allPages.map((page) => [page.path, page]));

const sectionPaths = new Set(allPages.flatMap((page) => parentPaths(page.path)));

const byTitle = (a: PageMeta, b: PageMeta) => a.title.localeCompare(b.title);
const byNavOrder = (a: PageMeta, b: PageMeta) =>
  (a.nav?.order ?? Infinity) - (b.nav?.order ?? Infinity) || byTitle(a, b);
/** Pages without a `published` date come last. */
export const byNewest = (a: PageMeta, b: PageMeta) =>
  (b.published ?? '').localeCompare(a.published ?? '') || byTitle(a, b);

const sortsNewest = (path: string) => pagesByPath.get(path)?.sort === 'newest';

function childrenOf(path: string) {
  return allPages
    .filter((page) => page.path.startsWith(path + '/'))
    .toSorted(sortsNewest(path) ? byNewest : byNavOrder);
}

/** A page for every file, plus a generated index for every directory without an index file. */
export function resolvePage(path: string): ContentPage | undefined {
  const page = pagesByPath.get(path);
  if (page) return {...page, generated: false, children: childrenOf(path)};
  if (!sectionPaths.has(path)) return undefined;
  const title = labelFromSlug(path.slice(path.lastIndexOf('/') + 1));
  const children = childrenOf(path);
  return {
    path,
    title,
    description: `All ${title} pages on SankeyDiagram.net: guides and examples for creating Sankey diagrams.`,
    lang: 'en',
    noindex: false,
    generated: true,
    children,
  };
}

/** The section a page belongs to, for a way back from the page. */
export function sectionOf(page: Pick<PageMeta, 'path'>) {
  const parent = parentPaths(page.path).at(-1);
  return parent ? resolvePage(parent) : undefined;
}

/**
 * `2026-12-01` -> `Dec 1, 2026` (`01.12.2026` on a German page): in the language of the page it is shown
 * on, never in the visitor's locale or time zone, so everyone reads the same date.
 */
export const formatDate = (isoDate: string, lang = 'en') =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString(lang === 'en' ? 'en-US' : lang, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });

export function allPagePaths() {
  return [...pagesByPath.keys(), ...[...sectionPaths].filter((path) => !pagesByPath.has(path))];
}

/** Language -> path for this page and its translations, whichever page declares the link. */
export function alternatesOf(page: ContentPage) {
  const alternates: Record<string, string> = {[page.lang]: page.path, ...page.translations};
  for (const other of allPages) {
    if (Object.values(other.translations ?? {}).includes(page.path)) {
      alternates[other.lang] = other.path;
    }
  }
  return alternates;
}

export interface NavItem {
  label: string;
  /** One line on what the page holds. */
  summary: string;
  path: string;
  lang: string;
  /** Only in a menu that is ordered by date. */
  published?: string;
}

export interface NavMenu {
  label: string;
  path: string;
  items: NavItem[];
}

const LATEST_COUNT = 5;

/**
 * One header menu per top-level section: the pages with a `nav` entry, or, for a section whose index has
 * `sort: newest`, its latest pages (noindex ones too, that only concerns crawlers).
 */
export const navMenus: NavMenu[] = [];

const navItem = (page: PageMeta, label: string, published?: string): NavItem => ({
  label,
  summary: page.summary ?? page.description,
  path: page.path,
  lang: page.lang,
  published,
});

const navigable = allPages
  .filter((page) => {
    const sectionPath = parentPaths(page.path).at(0);
    return page.nav && sectionPath && !sortsNewest(sectionPath);
  })
  .toSorted(byNavOrder);

for (const page of navigable) {
  const sectionPath = parentPaths(page.path)[0];
  let menu = navMenus.find((candidate) => candidate.path === sectionPath);
  if (!menu) {
    menu = {label: labelFromSlug(sectionPath.slice(1)), path: sectionPath, items: []};
    navMenus.push(menu);
  }
  menu.items.push(navItem(page, page.nav?.label ?? page.title));
}

for (const {title, path} of allPages) {
  if (!sortsNewest(path) || !sectionPaths.has(path) || parentPaths(path).length > 0) continue;
  navMenus.push({
    label: title,
    path,
    items: childrenOf(path)
      .slice(0, LATEST_COUNT)
      .map((page) => navItem(page, page.title, page.published)),
  });
}

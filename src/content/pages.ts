import {allPages} from 'content-collections';
import {parentPaths} from '@/content/paths';

type Page = (typeof allPages)[number];

export interface ContentPage {
  path: string;
  title: string;
  description: string;
  lang: string;
  translations?: Record<string, string>;
  noindex: boolean;
  published?: string;
  updated?: string;
  image?: string;
  /** Compiled MDX, absent on generated section indexes. */
  mdx?: string;
  /** Pages below this path, shown as a list under the content. */
  children: Page[];
}

export function labelFromSlug(slug: string) {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

const pagesByPath = new Map(allPages.map((page) => [page.path, page]));

const sectionPaths = new Set(allPages.flatMap((page) => parentPaths(page.path)));

function childrenOf(path: string) {
  return allPages
    .filter((page) => page.path.startsWith(path + '/'))
    .toSorted(
      (a, b) =>
        (a.nav?.order ?? Infinity) - (b.nav?.order ?? Infinity) || a.title.localeCompare(b.title),
    );
}

/** A page for every file, plus a generated index for every directory without an index file. */
export function resolvePage(path: string): ContentPage | undefined {
  const page = pagesByPath.get(path);
  if (page) return {...page, children: childrenOf(path)};
  if (!sectionPaths.has(path)) return undefined;
  const title = labelFromSlug(path.slice(path.lastIndexOf('/') + 1));
  return {
    path,
    title,
    description: `All ${title} pages on SankeyDiagram.net.`,
    lang: 'en',
    noindex: false,
    children: childrenOf(path),
  };
}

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

export interface NavMenu {
  label: string;
  path: string;
  items: {label: string; path: string; lang: string}[];
}

/** One header menu per top-level section that has pages with a `nav` entry. */
export const navMenus: NavMenu[] = Object.entries(
  Object.groupBy(
    allPages.flatMap(({nav, path, lang}) =>
      nav && parentPaths(path).length > 0 ? [{...nav, path, lang}] : [],
    ),
    ({path}) => path.split('/')[1],
  ),
).map(([slug, entries = []]) => ({
  label: labelFromSlug(slug),
  path: '/' + slug,
  items: entries.toSorted((a, b) => a.order - b.order),
}));

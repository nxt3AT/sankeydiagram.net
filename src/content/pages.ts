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

const DESCRIPTION_LENGTH = 155;

function truncate(text: string, length: number) {
  return text.length <= length ? text : `${text.slice(0, length - 1).trimEnd()}…`;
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
  if (page) return {...page, generated: false, children: childrenOf(path)};
  if (!sectionPaths.has(path)) return undefined;
  const title = labelFromSlug(path.slice(path.lastIndexOf('/') + 1));
  const children = childrenOf(path);
  return {
    path,
    title,
    description: truncate(
      `${title} on SankeyDiagram.net: ${children
        .filter((child) => !child.noindex)
        .map((child) => child.title)
        .join(', ')}.`,
      DESCRIPTION_LENGTH,
    ),
    lang: 'en',
    noindex: false,
    generated: true,
    children,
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
export const navMenus: NavMenu[] = [];

const navigable = allPages
  .flatMap(({nav, path, lang}) =>
    nav && parentPaths(path).length > 0 ? [{...nav, path, lang}] : [],
  )
  .toSorted((a, b) => a.order - b.order);

for (const {label, path, lang} of navigable) {
  const sectionPath = parentPaths(path)[0];
  let menu = navMenus.find((candidate) => candidate.path === sectionPath);
  if (!menu) {
    menu = {label: labelFromSlug(sectionPath.slice(1)), path: sectionPath, items: []};
    navMenus.push(menu);
  }
  menu.items.push({label, path, lang});
}

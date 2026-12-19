import {globSync, readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {resolvePage} from '@/content/pages';
import {urlPathFromFile} from '@/content/paths';

const mdxSources = new Map(
  globSync('**/*.mdx', {cwd: 'content'}).map((file) => [
    urlPathFromFile(file),
    readFileSync(`content/${file}`, 'utf8'),
  ]),
);

const internalLink = /\]\((\/[^)\s]*)\)|href=["'](\/[^"']*)["']/g;
const splatLink = /_splat: '([^']+)'/g;

/** Internal links with where they were found (once per page and target): MDX bodies and literal links in components and routes. */
function referencedLinks() {
  const found = new Map<string, {from: string; href: string}>();
  const add = (from: string, href: string) => found.set(`${from} ${href}`, {from, href});
  for (const [path, source] of mdxSources) {
    for (const [, markdown, html] of source.matchAll(internalLink)) {
      add(path, markdown ?? html);
    }
  }
  for (const file of globSync(['src/{components,routes}/**/*.tsx', 'src/content/templates.ts'])) {
    const source = readFileSync(file, 'utf8');
    for (const [, slug] of source.matchAll(splatLink)) add(file, '/' + slug);
    for (const [, , html] of source.matchAll(internalLink)) {
      if (html) add(file, html);
    }
  }
  return [...found.values()];
}

const homeSource = readFileSync('src/components/HomeContent.tsx', 'utf8');

const anchorsOf = (path: string) =>
  [
    ...(path === '/' ? homeSource : (mdxSources.get(path) ?? '')).matchAll(
      /\bid=["']([^"']+)["']/g,
    ),
  ].map(([, id]) => id);

describe('internal links', () => {
  const links = referencedLinks();

  it('are found in content and components', () => {
    expect(links.some(({from}) => from.startsWith('/how-to/'))).toBe(true);
    expect(links.some(({from}) => from.startsWith('src/'))).toBe(true);
  });

  it.each(links.map(({from, href}) => [from, href]))('%s links to %s which exists', (_, href) => {
    const [path, anchor] = href.replace(/\?[^#]*/, '').split('#');
    if (path !== '/') expect(resolvePage(path), `no page at ${path}`).toBeDefined();
    if (anchor) expect(anchorsOf(path), `no #${anchor} on ${path}`).toContain(anchor);
  });
});

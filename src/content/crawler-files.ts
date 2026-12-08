import {allPagePaths, alternatesOf, resolvePage} from '@/content/pages';
import {absoluteUrl} from '@/seo';

export function robotsTxt() {
  return [
    'User-agent: *',
    'Disallow: /cdn-cgi/',
    '',
    `Sitemap: ${absoluteUrl('/sitemap.xml')}`,
    '',
  ].join('\n');
}

interface SitemapEntry {
  path: string;
  lastmod?: string;
  alternates?: Record<string, string>;
}

function urlElement({path, lastmod, alternates = {}}: SitemapEntry) {
  const lastmodElement = lastmod ? `<lastmod>${lastmod}</lastmod>` : '';
  const alternateElements =
    Object.keys(alternates).length > 1
      ? Object.entries(alternates).map(
          ([lang, href]) =>
            `<xhtml:link rel="alternate" hreflang="${lang}" href="${absoluteUrl(href)}"/>`,
        )
      : [];
  return `<url><loc>${absoluteUrl(path)}</loc>${lastmodElement}${alternateElements.join('')}</url>`;
}

/** The home page and every indexable page; `lastmod` only where the page declares a date. */
export function sitemapXml() {
  const entries: SitemapEntry[] = allPagePaths().flatMap((path) => {
    const page = resolvePage(path);
    if (!page || page.noindex) return [];
    return [{path, lastmod: page.updated ?? page.published, alternates: alternatesOf(page)}];
  });
  const urls = [{path: '/'}, ...entries].map(urlElement).join('');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`;
}

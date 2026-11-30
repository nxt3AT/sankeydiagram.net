import {createFileRoute} from '@tanstack/react-router';
import {allPagePaths, alternatesOf, resolvePage} from '@/content/pages';
import {absoluteUrl} from '@/seo';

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

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () => {
        const entries: SitemapEntry[] = allPagePaths().flatMap((path) => {
          const page = resolvePage(path);
          if (!page || page.noindex) return [];
          return [
            {
              path,
              lastmod: page.updated ?? page.published,
              alternates: alternatesOf(page),
            },
          ];
        });
        const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${[{path: '/'}, ...entries].map(urlElement).join('')}</urlset>`;
        return new Response(body, {headers: {'Content-Type': 'application/xml; charset=utf-8'}});
      },
    },
  },
});

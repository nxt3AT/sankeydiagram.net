import {createFileRoute} from '@tanstack/react-router';
import {allPagePaths, resolvePage} from '@/content/pages';
import {absoluteUrl} from '@/seo';

export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: () => {
        const disallowed = [
          '/404',
          '/cdn-cgi/',
          ...allPagePaths().filter((path) => resolvePage(path)?.noindex),
        ];
        const body = [
          'User-agent: *',
          ...disallowed.map((path) => `Disallow: ${path}`),
          '',
          `Sitemap: ${absoluteUrl('/sitemap.xml')}`,
          '',
        ].join('\n');
        return new Response(body, {headers: {'Content-Type': 'text/plain; charset=utf-8'}});
      },
    },
  },
});

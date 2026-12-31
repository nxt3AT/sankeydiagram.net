import {describe, expect, it} from 'vitest';
import {robotsTxt, sitemapXml} from '@/content/crawler-files';

describe('robotsTxt', () => {
  it('points to the sitemap and blocks only /cdn-cgi/, not noindex pages (crawlers must see their tag)', () => {
    expect(robotsTxt()).toBe(
      'User-agent: *\nDisallow: /cdn-cgi/\n\nSitemap: https://sankeydiagram.net/sitemap.xml\n',
    );
  });
});

describe('sitemapXml', () => {
  const xml = sitemapXml();
  const urls = [...xml.matchAll(/<url>(.*?)<\/url>/g)].map(([, entry]) => entry);
  const entryFor = (path: string) =>
    urls.find((entry) => entry.startsWith(`<loc>https://sankeydiagram.net${path}</loc>`));

  it('lists the home page and indexable pages, but not noindex pages', () => {
    expect(entryFor('')).toBeDefined();
    expect(entryFor('/how-to/create-a-sankey-diagram')).toBeDefined();
    expect(entryFor('/how-to')).toBeDefined();
    expect(entryFor('/templates')).toBeDefined();
    expect(entryFor('/how-to/example-sankey-diagrams')).toBeDefined();
    expect(xml).not.toContain('/privacypolicy');
  });

  it('only has a lastmod where the page declares a date', () => {
    expect(entryFor('/how-to/create-a-sankey-diagram')).toContain('<lastmod>2026-12-01</lastmod>');
    expect(entryFor('')).not.toContain('lastmod');
    expect(entryFor('/how-to')).not.toContain('lastmod');
  });

  it('declares hreflang alternates on all three versions of the creation guide', () => {
    const guides = {
      en: '/how-to/create-a-sankey-diagram',
      de: '/how-to/sankey-diagramm-erstellen',
      es: '/how-to/diagrama-de-sankey-online',
    };
    for (const path of Object.values(guides)) {
      for (const [lang, alternate] of Object.entries(guides)) {
        expect(entryFor(path)).toContain(
          `hreflang="${lang}" href="https://sankeydiagram.net${alternate}"`,
        );
      }
    }
  });
});

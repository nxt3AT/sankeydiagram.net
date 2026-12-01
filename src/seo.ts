import {AUTHOR, OG_IMAGE, SITE_TITLE, SITE_URL, TWITTER_HANDLE, TWITTER_IMAGE} from '@/lib/site';

export const pageTitle = (title: string) => `${title} | ${SITE_TITLE}`;

interface PageHeadOptions {
  /** Final `<title>`; use `pageTitle()` to add the site name. */
  title: string;
  description: string;
  /** Root-relative path, e.g. `/how-to/create-a-sankey-diagram`. */
  path: string;
  lang?: string;
  noindex?: boolean;
  /** Let crawlers follow links on a `noindex` page. */
  followLinks?: boolean;
  image?: string;
  published?: string;
  updated?: string;
  /** Language -> path, emitted as hreflang alternates when there is more than one. */
  alternates?: Record<string, string>;
  jsonLd?: 'WebApplication' | 'Article';
}

export const absoluteUrl = (path: string) => (path === '/' ? SITE_URL : SITE_URL + path);

const OG_IMAGE_ALT = 'Sankey diagram with colored flows between labeled nodes';

const OG_LOCALES: Record<string, string> = {en: 'en_US', de: 'de_DE'};

function structuredData({
  jsonLd,
  title,
  description,
  path,
  lang = 'en',
  image,
  published,
  updated,
}: PageHeadOptions) {
  const url = absoluteUrl(path);
  if (jsonLd === 'WebApplication') {
    return {
      '@type': 'WebApplication',
      'name': SITE_TITLE,
      description,
      url,
      'applicationCategory': 'BusinessApplication',
      'operatingSystem': 'Any',
      'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'},
      'author': {'@type': 'Person', ...AUTHOR},
    };
  }
  return {
    '@type': 'Article',
    'headline': title,
    description,
    'inLanguage': lang,
    'image': absoluteUrl(image ?? OG_IMAGE),
    'datePublished': published,
    'dateModified': updated ?? published,
    'author': {'@type': 'Person', ...AUTHOR},
    'mainEntityOfPage': url,
  };
}

/** Title, description, canonical, Open Graph, Twitter, hreflang, robots and JSON-LD for one page. */
export function pageHead(options: PageHeadOptions) {
  const {
    title,
    description,
    path,
    lang = 'en',
    noindex,
    followLinks = false,
    image,
    published,
    updated,
    alternates,
  } = options;
  const url = absoluteUrl(path);
  const isArticle = options.jsonLd === 'Article';

  return {
    meta: [
      {title},
      {name: 'description', content: description},
      ...(noindex
        ? [{name: 'robots', content: followLinks ? 'noindex, follow' : 'noindex, nofollow'}]
        : []),
      {property: 'og:title', content: title},
      {property: 'og:description', content: description},
      {property: 'og:type', content: isArticle ? 'article' : 'website'},
      {property: 'og:url', content: url},
      {property: 'og:image', content: absoluteUrl(image ?? OG_IMAGE)},
      ...(image
        ? []
        : [
            {property: 'og:image:width', content: '1200'},
            {property: 'og:image:height', content: '630'},
            {property: 'og:image:alt', content: OG_IMAGE_ALT},
          ]),
      {property: 'og:locale', content: OG_LOCALES[lang] ?? lang},
      ...(published ? [{property: 'article:published_time', content: published}] : []),
      ...(updated ? [{property: 'article:modified_time', content: updated}] : []),
      {name: 'twitter:card', content: 'summary'},
      {name: 'twitter:title', content: title},
      {name: 'twitter:description', content: description},
      {name: 'twitter:creator', content: TWITTER_HANDLE},
      {name: 'twitter:image', content: absoluteUrl(image ?? TWITTER_IMAGE)},
    ],
    links: [
      {rel: 'canonical', href: url},
      ...(alternates && Object.keys(alternates).length > 1
        ? Object.entries(alternates).map(([hreflang, alternatePath]) => ({
            rel: 'alternate',
            hrefLang: hreflang,
            href: absoluteUrl(alternatePath),
          }))
        : []),
    ],
    scripts: options.jsonLd
      ? [
          {
            type: 'application/ld+json',
            children: JSON.stringify({
              '@context': 'https://schema.org',
              ...structuredData(options),
            }),
          },
        ]
      : [],
  };
}

/** Head of the 404 page and of any URL that matches no page. */
export const notFoundHead = () =>
  pageHead({
    title: pageTitle('404 Not Found'),
    description: 'The page you are looking for does not exist.',
    path: '/404',
    noindex: true,
    followLinks: true,
  });

import {lazy, Suspense} from 'react';
import {HeadContent, Scripts, createRootRoute, useRouterState} from '@tanstack/react-router';

import appCss from '@/styles.css?url';
import {SITE_TITLE} from '@/lib/site';
import {THEME_INIT_SCRIPT} from '@/lib/theme';
import {NavigationBar} from '@/components/NavigationBar';
import {NotFound} from '@/components/content/NotFound';

const Devtools = import.meta.env.DEV ? lazy(() => import('@/components/Devtools')) : undefined;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1, interactive-widget=resizes-content',
      },
      {property: 'og:site_name', content: SITE_TITLE},
    ],
    links: [
      {rel: 'stylesheet', href: appCss},
      {rel: 'icon', type: 'image/png', href: '/favicon.png'},
      {rel: 'apple-touch-icon', href: '/apple-touch-icon.png'},
      {rel: 'manifest', href: '/manifest.webmanifest'},
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
});

function RootDocument({children}: {children: React.ReactNode}) {
  const lang = useRouterState({
    select: (state) => state.matches.find((match) => match.routeId === '/$')?.loaderData?.lang,
  });

  return (
    <html lang={lang ?? 'en'} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{__html: THEME_INIT_SCRIPT}} />
        <HeadContent />
      </head>
      <body className='flex min-h-dvh flex-col font-sans antialiased [overflow-wrap:anywhere]'>
        <NavigationBar />
        {children}
        {Devtools && (
          <Suspense>
            <Devtools />
          </Suspense>
        )}
        <Scripts />
      </body>
    </html>
  );
}

import {HeadContent, Scripts, createRootRoute, useRouterState} from '@tanstack/react-router';
import {TanStackRouterDevtoolsPanel} from '@tanstack/react-router-devtools';
import {TanStackDevtools} from '@tanstack/react-devtools';

import appCss from '../styles.css?url';
import {SITE_TITLE} from '@/lib/site';
import {NavigationBar} from '@/components/NavigationBar.tsx';
import {NotFound} from '@/components/content/NotFound';

const THEME_INIT_SCRIPT =
  "(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {property: 'og:site_name', content: SITE_TITLE},
    ],
    links: [
      {rel: 'stylesheet', href: appCss},
      {rel: 'icon', type: 'image/png', href: '/favicon.png'},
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
      <body className='flex min-h-screen flex-col font-sans antialiased [overflow-wrap:anywhere]'>
        <NavigationBar />
        {children}
        <TanStackDevtools
          config={{
            position: 'bottom-right',
          }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  );
}

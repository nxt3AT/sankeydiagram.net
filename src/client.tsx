import {StrictMode, startTransition, useEffect, useState} from 'react';
import {hydrateRoot} from 'react-dom/client';
import {RouterClient} from '@tanstack/react-router/ssr/client';
import {SITE_URL} from '@/lib/site';
import {getRouter} from '@/router';
import {capturePage, PrerenderedPage} from '@/lib/prerendered-page';

// Cloudflare previews and local tests can serve production builds, so check the browser's origin.
if (
  import.meta.env.PROD &&
  import.meta.env.MODE === 'production' &&
  window.location.origin === SITE_URL &&
  !navigator.webdriver
) {
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://if.sankeydiagram.net/script.js?siteId=d515f97e-6c7a-46f2-8f4b-7d793903bc22';
  document.head.append(script);
}

const router = getRouter();

function Client() {
  // Keep the original node while on the initial page. Only copy it if rendering fails.
  const [page, setPage] = useState(() => capturePage(document));
  useEffect(() => {
    if (!page) return;
    return router.subscribe('onResolved', ({toLocation}) => {
      if (toLocation.pathname !== page.path) setPage(null);
    });
  }, [page]);

  return (
    <PrerenderedPage value={page}>
      <RouterClient router={router} />
    </PrerenderedPage>
  );
}

// Replaces TanStack Start's default client entry, which also bundles its server-function client
// and the serialiser behind it (about 11 KB gzipped). The site has no server, so the router's own
// hydration is all it needs.
startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <Client />
    </StrictMode>,
  );
});

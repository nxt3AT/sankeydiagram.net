import {StrictMode, startTransition} from 'react';
import {hydrateRoot} from 'react-dom/client';
import {RouterClient} from '@tanstack/react-router/ssr/client';
import {getRouter} from '@/router';

// Replaces TanStack Start's default client entry, which also bundles its server-function client
// and the serialiser behind it (about 11 KB gzipped). The site has no server, so the router's own
// hydration is all it needs.
startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <RouterClient router={getRouter()} />
    </StrictMode>,
  );
});

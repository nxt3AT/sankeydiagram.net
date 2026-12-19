import {CatchBoundary, ClientOnly, createFileRoute} from '@tanstack/react-router';
import {Editor} from '@/components/sankey/Editor';
import {EditorError} from '@/components/sankey/EditorError';
import {EditorSkeleton} from '@/components/sankey/EditorSkeleton';
import {SiteFooter} from '@/components/SiteFooter';
import {HomeContent} from '@/components/HomeContent';
import {SITE_DESCRIPTION} from '@/lib/site';
import {pageHead, pageTitle} from '@/seo';

export const Route = createFileRoute('/')({
  head: () =>
    pageHead({
      title: pageTitle('Free Sankey Diagram Generator Online'),
      description: SITE_DESCRIPTION,
      path: '/',
      jsonLd: 'WebApplication',
    }),
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <>
      <main>
        <noscript>
          <p className='text-muted-foreground px-4 py-3 text-sm'>
            The diagram editor needs JavaScript.
          </p>
        </noscript>
        <ClientOnly fallback={<EditorSkeleton />}>
          <CatchBoundary getResetKey={() => 'editor'} errorComponent={EditorError}>
            <Editor />
          </CatchBoundary>
        </ClientOnly>
        <HomeContent />
      </main>
      <SiteFooter />
    </>
  );
}

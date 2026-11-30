import {ClientOnly, createFileRoute} from '@tanstack/react-router';
import {Editor} from '@/components/sankey/Editor';
import {EditorSkeleton} from '@/components/sankey/EditorSkeleton';
import {SiteFooter} from '@/components/SiteFooter';
import {HomeContent} from '@/components/HomeContent';
import {SITE_DESCRIPTION} from '@/lib/site';
import {pageHead} from '@/seo';

export const Route = createFileRoute('/')({
  head: () =>
    pageHead({
      title: 'SankeyDiagram Tool: Generate Sankey Diagrams with ease',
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
        <ClientOnly fallback={<EditorSkeleton />}>
          <Editor />
        </ClientOnly>
        <HomeContent />
      </main>
      <SiteFooter />
    </>
  );
}

import {use} from 'react';
import {Link, useLocation} from '@tanstack/react-router';
import {SiteFooter} from '@/components/SiteFooter';
import {ContentLayout} from '@/components/content/ContentLayout';
import {Button, buttonVariants} from '@/components/ui/button';
import {mountStaticContent, PrerenderedPage} from '@/lib/prerendered-page';
import {pageTitle} from '@/seo';

const BANNER_TEXT: Record<string, {message: string; reload: string}> = {
  en: {message: 'Interactive features are unavailable.', reload: 'Reload'},
  de: {message: 'Interaktive Funktionen sind nicht verfügbar.', reload: 'Neu laden'},
  es: {message: 'Las funciones interactivas no están disponibles.', reload: 'Recargar'},
};

/** A transient render failure must leave the route's robots directives intact. */
export function ErrorPage() {
  const page = use(PrerenderedPage);
  const path = useLocation({select: (location) => location.pathname});
  if (page && page.path === path) {
    const Content = page.isHome ? 'main' : 'div';
    const banner = BANNER_TEXT[page.lang] ?? BANNER_TEXT.en;
    return (
      <>
        <div data-nosnippet role='status' className='bg-muted px-4 py-2 text-center text-sm'>
          {banner.message}{' '}
          <button type='button' className='underline' onClick={() => window.location.reload()}>
            {banner.reload}
          </button>
        </div>
        <Content
          className='contents'
          ref={(node) => {
            if (node) mountStaticContent(node, page.content);
          }}
        />
        <SiteFooter />
      </>
    );
  }

  return (
    <ContentLayout>
      <title>{pageTitle('Something went wrong')}</title>
      <h1 className='text-3xl font-bold'>Something went wrong</h1>
      <p className='mt-3 text-muted-foreground'>This page could not be shown.</p>
      <div className='mt-6 flex flex-wrap gap-2'>
        <Button size='lg' onClick={() => window.location.reload()}>
          Reload
        </Button>
        <Link to='/' className={buttonVariants({size: 'lg', variant: 'outline'})}>
          Open the editor
        </Link>
      </div>
    </ContentLayout>
  );
}

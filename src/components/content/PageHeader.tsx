import type {ComponentProps} from 'react';
import {Link} from '@tanstack/react-router';
import {ArrowLeft} from 'lucide-react';
import {formatDate, sectionOf} from '@/content/pages';
import type {ContentPage} from '@/content/pages';

const UPDATED: Record<string, string> = {en: 'Updated', de: 'Aktualisiert', es: 'Actualizado'};

/** The page's `h1` with a link back to its section above it and its dates below it. */
export function PageHeader({page, ...props}: ComponentProps<'h1'> & {page: ContentPage}) {
  const section = sectionOf(page);
  return (
    <header className='not-prose mb-7 sm:mb-8'>
      {section && (
        <Link
          to='/$'
          params={{_splat: section.path.slice(1)}}
          // Not marked as the current page just because this page lies below it.
          activeOptions={{exact: true}}
          className='text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm font-medium'
        >
          <ArrowLeft className='size-3.5' aria-hidden />
          {section.title}
        </Link>
      )}
      <h1
        className='text-3xl font-semibold tracking-tight text-balance sm:text-4xl sm:leading-tight'
        {...props}
      />
      {page.published && (
        <p className='text-muted-foreground mt-3 text-sm'>
          <time dateTime={page.published}>{formatDate(page.published, page.lang)}</time>
          {page.updated && page.updated !== page.published && (
            <>
              <span aria-hidden> · </span>
              {UPDATED[page.lang] ?? UPDATED.en}{' '}
              <time dateTime={page.updated}>{formatDate(page.updated, page.lang)}</time>
            </>
          )}
        </p>
      )}
    </header>
  );
}

import {Link} from '@tanstack/react-router';
import {formatDate} from '@/content/pages';
import type {ContentPage} from '@/content/pages';
import {cn} from '@/lib/utils';

/** A section index: one row per page with its summary, and its date where the section is ordered by date. */
export function PageList({pages, dated}: {pages: ContentPage['children']; dated: boolean}) {
  return (
    <ul className='not-prose mt-8 divide-y border-y'>
      {pages.map((page) => (
        <li key={page.path} lang={page.lang}>
          <Link
            to='/$'
            params={{_splat: page.path.slice(1)}}
            className={cn('group grid gap-x-6 gap-y-1 py-5', dated && 'sm:grid-cols-[7rem_1fr]')}
          >
            {dated && page.published && (
              <time
                dateTime={page.published}
                className='text-muted-foreground text-sm tabular-nums sm:pt-0.5'
              >
                {formatDate(page.published, page.lang)}
              </time>
            )}
            <div className={cn(dated && 'sm:col-start-2')}>
              <p className='group-hover:text-link font-semibold tracking-tight text-pretty underline-offset-4 group-hover:underline sm:text-lg'>
                {page.title}
              </p>
              <p className='text-muted-foreground mt-1 text-[0.9375rem] leading-relaxed text-pretty'>
                {page.summary ?? page.description}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

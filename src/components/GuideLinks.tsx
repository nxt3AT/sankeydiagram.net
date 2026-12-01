import {Link} from '@tanstack/react-router';
import {resolvePage} from '@/content/pages';

const guides = (resolvePage('/how-to')?.children ?? []).filter((page) => !page.noindex);

/** Links to the pages of the how-to section, written in the language of each page. */
export function GuideLinks({
  className,
  showSummaries = false,
}: {
  className?: string;
  showSummaries?: boolean;
}) {
  return (
    <ul className={className}>
      {guides.map((page) => (
        <li key={page.path}>
          <Link
            to='/$'
            params={{_splat: page.path.slice(1)}}
            lang={page.lang}
            className='text-link font-medium underline-offset-2 hover:underline'
          >
            {page.title}
          </Link>
          {showSummaries && (
            <p className='text-muted-foreground mt-1 text-sm' lang={page.lang}>
              {page.summary ?? page.description}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

import {Link} from '@tanstack/react-router';
import {Citation} from '@/components/Citation';
import {AUTHOR, REPOSITORY_URL} from '@/lib/site';

export function SiteFooter() {
  return (
    <footer className='bg-card border-t px-4 flex flex-col items-center gap-4 py-8 text-center text-sm text-muted-foreground'>
      <p>
        <strong>Sankey Diagram Generator</strong> provided for free by{' '}
        <a href={AUTHOR.url} className='underline'>
          {AUTHOR.name}
        </a>{' '}
        and{' '}
        <a href={REPOSITORY_URL} rel='nofollow' className='underline'>
          Open Source contributions
        </a>
        .
      </p>
      <div className='flex flex-col gap-1.5 font-mono text-xs'>
        <Citation />
        <a href={`${REPOSITORY_URL}/blob/main/CITATION.cff`} className='underline'>
          Citation metadata (CITATION.cff)
        </a>
      </div>
      <p>
        <Link to='/$' params={{_splat: 'privacypolicy'}} rel='nofollow' className='underline'>
          Privacy Policy
        </Link>
      </p>
    </footer>
  );
}

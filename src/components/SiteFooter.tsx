import {Link} from '@tanstack/react-router';
import {Citation} from '@/components/Citation';
import {REPOSITORY_URL} from '@/lib/site';

export function SiteFooter() {
  return (
    <footer className='bg-card border-t px-4 py-8 text-center text-sm text-muted-foreground'>
      <p>
        <strong>Sankey Diagram Generator</strong> provided for free by{' '}
        <a href='https://jonasdoesthings.com/' className='underline'>
          JonasDoesThings
        </a>{' '}
        and{' '}
        <a href={REPOSITORY_URL} rel='nofollow' className='underline'>
          Open Source contributions
        </a>
        .{' '}
        <a href={`${REPOSITORY_URL}/blob/main/CITATION.cff`} className='underline'>
          (cff citation metadata)
        </a>
      </p>
      <div className='mt-2 font-mono text-xs'>
        <Citation />
      </div>
      <p className='mt-2'>
        <Link to='/$' params={{_splat: 'privacypolicy'}} rel='nofollow' className='underline'>
          Privacy Policy
        </Link>
      </p>
    </footer>
  );
}

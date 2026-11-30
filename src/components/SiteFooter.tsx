import {Link} from '@tanstack/react-router';
import {REPOSITORY_URL} from '@/lib/site';

export function SiteFooter() {
  return (
    <footer className='border-t px-4 py-8 text-center text-sm text-muted-foreground'>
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
      <p className='mt-2 font-mono text-xs'>
        Lorenz, J. (2021). <cite>SankeyDiagram.net</cite> [Computer software]. Zenodo.{' '}
        <a href='https://doi.org/10.5281/zenodo.22033733' className='underline'>
          https://doi.org/10.5281/zenodo.22033733
        </a>
      </p>
      <p className='mt-2'>
        <Link to='/$' params={{_splat: 'privacypolicy'}} rel='nofollow' className='underline'>
          Privacy Policy
        </Link>
      </p>
    </footer>
  );
}

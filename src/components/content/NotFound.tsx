import {Link} from '@tanstack/react-router';
import {ContentLayout} from '@/components/content/ContentLayout';
import {buttonVariants} from '@/components/ui/button';
import {pageTitle} from '@/seo';

export function NotFound() {
  return (
    <ContentLayout>
      <title>{pageTitle('404 Not Found')}</title>
      <meta
        name='description'
        content='This page does not exist or has moved. Open the Sankey diagram editor instead.'
      />
      <meta name='robots' content='noindex, follow' />
      <div className='mx-auto max-w-measure'>
        <h1 className='text-3xl font-semibold tracking-tight sm:text-4xl'>Page not found</h1>
        <p className='text-muted-foreground mt-3 text-lg'>This page does not exist or has moved.</p>
        <Link to='/' className={buttonVariants({size: 'lg', className: 'mt-6'})}>
          Open the editor
        </Link>
      </div>
    </ContentLayout>
  );
}

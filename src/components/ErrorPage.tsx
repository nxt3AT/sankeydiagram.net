import {Link} from '@tanstack/react-router';
import {ContentLayout} from '@/components/content/ContentLayout';
import {Button, buttonVariants} from '@/components/ui/button';
import {pageTitle} from '@/seo';

/** A transient render failure must leave the route's robots directives intact. */
export function ErrorPage() {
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

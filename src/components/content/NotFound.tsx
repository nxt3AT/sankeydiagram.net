import {Link} from '@tanstack/react-router';
import {ContentLayout} from '@/components/content/ContentLayout';
import {buttonVariants} from '@/components/ui/button';

export function NotFound() {
  return (
    <ContentLayout>
      <h1 className='text-3xl font-bold'>Page not found</h1>
      <p className='mt-3 text-muted-foreground'>This page does not exist or has moved.</p>
      <Link to='/' className={buttonVariants({size: 'lg', className: 'mt-6'})}>
        Open the editor
      </Link>
    </ContentLayout>
  );
}

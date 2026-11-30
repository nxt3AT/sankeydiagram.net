import {createFileRoute} from '@tanstack/react-router';
import {NotFound} from '@/components/content/NotFound';
import {pageHead, pageTitle} from '@/seo';

export const Route = createFileRoute('/404')({
  head: () =>
    pageHead({
      title: pageTitle('404 Not Found'),
      description: 'The page you are looking for does not exist.',
      path: '/404',
      noindex: true,
    }),
  component: NotFound,
});

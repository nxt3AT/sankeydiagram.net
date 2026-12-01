import {createFileRoute} from '@tanstack/react-router';
import {NotFound} from '@/components/content/NotFound';
import {notFoundHead} from '@/seo';

export const Route = createFileRoute('/404')({
  head: notFoundHead,
  component: NotFound,
});

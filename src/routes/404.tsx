import {createFileRoute} from '@tanstack/react-router';
import {NotFound} from '@/components/content/NotFound';

export const Route = createFileRoute('/404')({
  component: NotFound,
});

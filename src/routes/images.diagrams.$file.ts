import {createFileRoute} from '@tanstack/react-router';
import {diagramSvg} from '@/components/content/diagram-images.server';

export const Route = createFileRoute('/images/diagrams/$file')({
  server: {
    handlers: {
      GET: ({params}) => {
        const svg = diagramSvg(`/images/diagrams/${params.file}`);
        if (!svg) return new Response(null, {status: 404});
        return new Response(svg, {headers: {'Content-Type': 'image/svg+xml; charset=utf-8'}});
      },
    },
  },
});

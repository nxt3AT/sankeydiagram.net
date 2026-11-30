import {StaticSankey} from '@/components/sankey/StaticSankey';
import {buttonVariants} from '@/components/ui/button';
import {buildShareUrl} from '@/lib/sankey/share-link';
import type {SankeySettings} from '@/lib/sankey/settings';

interface SankeyExampleProps {
  input: string;
  settings?: Partial<SankeySettings>;
  /** Describes the diagram for people who cannot see it. */
  alt: string;
  caption?: string;
  editLabel?: string;
}

/** A diagram's input next to the diagram it produces, with a link that opens the input in the editor. */
export function SankeyExample({
  input,
  settings,
  alt,
  caption,
  editLabel = 'Open in editor',
}: SankeyExampleProps) {
  return (
    <figure className='not-prose my-8 flex flex-col gap-3'>
      <StaticSankey input={input} settings={settings} label={alt} className='rounded-lg border' />
      <pre className='bg-muted overflow-x-auto rounded-lg border p-4 font-mono text-sm'>
        <code>{input}</code>
      </pre>
      {caption && <figcaption className='text-sm text-muted-foreground'>{caption}</figcaption>}
      <a
        href={buildShareUrl(input, settings)}
        className={buttonVariants({className: 'self-start'})}
      >
        {editLabel}
      </a>
    </figure>
  );
}

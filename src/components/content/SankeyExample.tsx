import {CopyButton} from '@/components/content/CopyButton';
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
    <figure className='breakout not-prose my-10 flex flex-col gap-4'>
      <StaticSankey input={input} settings={settings} label={alt} className='rounded-lg border' />
      {/* The diagram is wider than the text column, its input and the actions line up with the text. */}
      <div className='mx-auto flex w-full max-w-measure flex-col gap-3'>
        {caption && <figcaption className='text-muted-foreground text-sm'>{caption}</figcaption>}
        <div className='bg-muted rounded-lg border'>
          <div className='flex justify-end px-2 pt-2'>
            <CopyButton
              value={input}
              title='Copy input'
              className={buttonVariants({
                variant: 'outline',
                size: 'xs',
                className: 'cursor-copy hover:no-underline',
              })}
            >
              Copy
            </CopyButton>
          </div>
          <pre className='overflow-x-auto p-4 pt-2 font-mono text-[0.8125rem] leading-relaxed'>
            <code>{input}</code>
          </pre>
        </div>
        <a
          href={buildShareUrl(input, settings)}
          className={buttonVariants({className: 'self-start'})}
        >
          {editLabel}
        </a>
      </div>
    </figure>
  );
}

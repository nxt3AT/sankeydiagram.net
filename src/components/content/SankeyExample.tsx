import {ArrowRight} from 'lucide-react';
import {CopyButton} from '@/components/content/CopyButton';
import type {CopyMessages} from '@/components/content/CopyButton';
import {StaticSankey} from '@/components/sankey/StaticSankey';
import {buttonVariants} from '@/components/ui/button';
import {buildShareUrl} from '@/lib/sankey/share-link';
import type {SankeySettings} from '@/lib/sankey/settings';

export interface SankeyExampleProps {
  /**
   * Unique, stable slug without an extension. Use lowercase letters, digits and hyphens.
   * For example, `monthly-budget-sankey-diagram` publishes the diagram at `/images/diagrams/monthly-budget-sankey-diagram.svg`.
   */
  imageName: string;
  input: string;
  settings?: Partial<SankeySettings>;
  /** Describes the diagram for people who cannot see it. */
  alt: string;
  caption?: string;
  editLabel?: string;
  copyLabels?: CopyMessages & {button: string; title: string};
  /** Places a larger primary action right under the diagram instead of below the code block. */
  prominent?: boolean;
}

/** A diagram's input next to the diagram it produces, with a link that opens the input in the editor. */
export function SankeyExample({
  imageName,
  input,
  settings,
  alt,
  caption,
  editLabel = 'Open in editor',
  copyLabels,
  prominent = false,
}: SankeyExampleProps) {
  const action = (
    <a
      href={buildShareUrl(input, settings)}
      rel='nofollow'
      className={buttonVariants({
        size: prominent ? 'lg' : 'default',
        className: prominent ? 'self-start px-4' : 'self-start',
      })}
    >
      {editLabel}
      {prominent && <ArrowRight className='size-4' data-icon='inline-end' aria-hidden />}
    </a>
  );

  return (
    <figure className='breakout not-prose my-10 flex flex-col gap-4'>
      <StaticSankey
        imageName={imageName}
        settings={settings}
        alt={alt}
        className='rounded-lg border'
      />
      {/* The diagram is wider than the text column, its input and the actions line up with the text. */}
      <div className='mx-auto flex w-full max-w-measure flex-col gap-3'>
        {caption && <figcaption className='text-muted-foreground text-sm'>{caption}</figcaption>}
        {prominent && action}
        <div className='bg-muted rounded-lg border'>
          <div className='flex justify-end px-2 pt-2'>
            <CopyButton
              value={input}
              title={copyLabels?.title ?? 'Copy input'}
              messages={copyLabels}
              className={buttonVariants({
                variant: 'outline',
                size: 'xs',
                className: 'cursor-copy hover:no-underline',
              })}
            >
              {copyLabels?.button ?? 'Copy'}
            </CopyButton>
          </div>
          <pre className='overflow-x-auto p-4 pt-2 font-mono text-[0.8125rem] leading-relaxed'>
            <code>{input}</code>
          </pre>
        </div>
        {!prominent && action}
      </div>
    </figure>
  );
}

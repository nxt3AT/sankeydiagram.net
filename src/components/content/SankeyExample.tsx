import {buttonVariants} from '@/components/ui/button';
import {buildShareUrl} from '@/lib/sankey/share-link';
import type {SankeySettings} from '@/lib/sankey/settings';

interface SankeyExampleProps {
  input: string;
  settings?: Partial<SankeySettings>;
  image?: string;
  alt?: string;
  width?: number;
  height?: number;
  caption?: string;
  editLabel?: string;
}

function ExamplePicture({
  src,
  alt,
  width,
  height,
}: {
  src: string;
  alt?: string;
  width: number;
  height: number;
}) {
  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading='lazy'
      decoding='async'
      className='h-auto w-full rounded-lg border'
    />
  );
}

/** A diagram's input next to its picture, with a link that opens the input in the editor. */
export function SankeyExample({
  input,
  settings,
  image,
  alt = '',
  width = 1920,
  height = 1080,
  caption,
  editLabel = 'Open in editor',
}: SankeyExampleProps) {
  return (
    <figure className='not-prose my-8 flex flex-col gap-3'>
      <div className={image ? 'grid items-start gap-4 md:grid-cols-2' : undefined}>
        <pre className='overflow-x-auto rounded-lg border bg-muted p-4 font-mono text-sm'>
          <code>{input}</code>
        </pre>
        {image && <ExamplePicture src={image} alt={alt} width={width} height={height} />}
      </div>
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

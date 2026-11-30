import {useState} from 'react';
import {Copy, FileText, Image, ImageDown, Link} from 'lucide-react';
import {ActionButton} from '@/components/sankey/ActionButton';
import {Input} from '@/components/ui/input';
import {ToggleGroup, ToggleGroupItem} from '@/components/ui/toggle-group';
import {useSankey} from '@/lib/sankey-context';
import {copyPNG, exportAsPNG, exportAsSVG, exportAsTextFile} from '@/lib/sankey/download';
import {buildShareUrl} from '@/lib/sankey/share-link';

const SCALES = ['1', '2', '3'];
const LONG_LINK_LENGTH = 2000;

function Section({title, children}: {title: string; children: React.ReactNode}) {
  return (
    <section className='flex flex-col gap-2'>
      <h3 className='text-muted-foreground text-xs font-semibold tracking-wide uppercase'>
        {title}
      </h3>
      {children}
    </section>
  );
}

function ShareLink() {
  const {input, settings, nodePositions, diagram} = useSankey();
  const names = new Set(diagram.flows.flatMap((flow) => [flow.source, flow.target]));
  const positions = Object.fromEntries(
    Object.entries(nodePositions).filter(([name]) => names.has(name)),
  );
  const url = new URL(buildShareUrl(input, settings, positions), window.location.origin).href;

  return (
    <>
      <Input
        readOnly
        aria-label='Share link'
        value={url}
        className='font-mono text-xs pointer-coarse:h-10'
        onFocus={(event) => event.target.select()}
      />
      <ActionButton
        icon={Link}
        variant='outline'
        doneLabel='Link copied'
        onAction={() => navigator.clipboard.writeText(url)}
      >
        Copy share link
      </ActionButton>
      <p className='text-muted-foreground text-xs'>
        {url.length.toLocaleString()} characters. The link contains your diagram data, so anyone
        with it can read it.
        {url.length > LONG_LINK_LENGTH && ' Some chat apps and sites cut off links this long.'}
      </p>
    </>
  );
}

export function ExportTab() {
  const {input, settings, diagram, svgRef} = useSankey();
  const [scale, setScale] = useState('2');
  const hasDiagram = diagram.flows.length > 0;
  const factor = Number(scale);

  function withSvg(action: (svg: SVGSVGElement) => Promise<void>) {
    return () => {
      if (!svgRef.current) throw new Error('There is no diagram to export yet.');
      return action(svgRef.current);
    };
  }

  return (
    <div className='flex flex-col gap-5'>
      {!hasDiagram && (
        <p className='text-muted-foreground bg-muted rounded-lg px-3 py-2 text-sm'>
          Add some flows in the Input tab to export a diagram.
        </p>
      )}

      <Section title='Image'>
        <div className='flex items-center justify-between gap-2'>
          <span className='text-sm font-medium' id='export-scale'>
            PNG scale
          </span>
          <ToggleGroup
            aria-labelledby='export-scale'
            spacing={0}
            variant='outline'
            value={[scale]}
            onValueChange={([next]) => next && setScale(next)}
          >
            {SCALES.map((value) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className='aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary w-10 pointer-coarse:h-10'
              >
                {value}×
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <p className='text-muted-foreground -mt-1 text-xs tabular-nums'>
          {settings.canvasWidth * factor} × {settings.canvasHeight * factor} pixels
        </p>
        <ActionButton
          icon={ImageDown}
          doneLabel='Downloaded'
          disabled={!hasDiagram}
          onAction={withSvg((svg) => exportAsPNG(svg, factor))}
        >
          Download PNG
        </ActionButton>
        {typeof ClipboardItem !== 'undefined' && (
          <ActionButton
            icon={Copy}
            doneLabel='Image copied'
            variant='outline'
            disabled={!hasDiagram}
            onAction={withSvg((svg) => copyPNG(svg, factor))}
          >
            Copy PNG to clipboard
          </ActionButton>
        )}
        <ActionButton
          icon={Image}
          doneLabel='Downloaded'
          variant='outline'
          disabled={!hasDiagram}
          onAction={withSvg(exportAsSVG)}
        >
          Download SVG
        </ActionButton>
      </Section>

      <Section title='Share'>
        <ShareLink />
      </Section>

      <Section title='Data'>
        <ActionButton
          icon={FileText}
          doneLabel='Downloaded'
          variant='outline'
          onAction={() => exportAsTextFile(input)}
        >
          Download text file
        </ActionButton>
      </Section>
    </div>
  );
}

import {useState} from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  FileText,
  Image,
  ImageDown,
  Link,
  Loader2,
  Quote,
} from 'lucide-react';
import {Citation} from '@/components/Citation';
import {ActionButton, ActionStatusMessage, useActionStatus} from '@/components/sankey/ActionButton';
import {PanelSection} from '@/components/sankey/PanelSection';
import {Button} from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {Input} from '@/components/ui/input';
import {ToggleGroup, ToggleGroupItem} from '@/components/ui/toggle-group';
import {CITATION, CITATION_BIBTEX, CITATION_TEXT} from '@/lib/citation';
import {useSankey} from '@/lib/sankey-context';
import {
  copyPNG,
  copyText,
  exportAsPNG,
  exportAsSVG,
  exportAsTextFile,
  fitsPng,
  hasClipboard,
} from '@/lib/sankey/download';
import {buildShareUrl} from '@/lib/sankey/share-link';
import {formatDiagramText} from '@/lib/sankey/text-file';

const SCALES = [1, 2, 3];
const LONG_LINK_LENGTH = 2000;

const CITATION_FORMATS = [
  {
    id: 'apa',
    label: 'Copy citation (APA)',
    description: 'Plain text with DOI',
    doneLabel: 'Citation copied',
    text: CITATION_TEXT,
  },
  {
    id: 'bibtex',
    label: 'Copy BibTeX',
    description: 'For LaTeX and reference managers',
    doneLabel: 'BibTeX copied',
    text: CITATION_BIBTEX,
  },
  {
    id: 'doi',
    label: 'Copy DOI',
    description: CITATION.doi,
    doneLabel: 'DOI copied',
    text: CITATION.doi,
  },
] as const;

function CiteAction() {
  const {status, busy, run} = useActionStatus();

  return (
    <div className='flex flex-col gap-1'>
      <div className='flex w-full'>
        <Button
          variant='outline'
          className='min-w-0 flex-1 justify-start rounded-r-none border-r-0 aria-disabled:opacity-50 focus-visible:z-10'
          aria-disabled={busy || undefined}
          onClick={() => run(() => copyText(CITATION_TEXT), 'Citation copied')}
        >
          {busy ? (
            <Loader2 className='animate-spin' />
          ) : status.type === 'done' ? (
            <Check />
          ) : (
            <Quote />
          )}
          {status.type === 'done' ? status.label : 'Cite this tool'}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant='outline'
                size='icon'
                aria-label='More citation formats'
                className='rounded-l-none focus-visible:z-10'
                disabled={busy}
              />
            }
          >
            <ChevronDown className='text-muted-foreground' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-64'>
            {CITATION_FORMATS.map((format) => (
              <DropdownMenuItem
                key={format.id}
                className='flex-col items-start gap-0'
                onClick={() => run(() => copyText(format.text), format.doneLabel)}
              >
                <span className='font-medium'>{format.label}</span>
                <span className='text-muted-foreground text-xs'>{format.description}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ActionStatusMessage status={status} />
    </div>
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
        className='font-mono text-base md:text-xs'
        onFocus={(event) => event.target.select()}
      />
      <ActionButton
        icon={Link}
        variant='outline'
        doneLabel='Link copied'
        onAction={() => copyText(url)}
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

function DownloadTextAction() {
  const {input, settings} = useSankey();
  const {status, busy, run} = useActionStatus();

  return (
    <div className='flex flex-col gap-1'>
      <div className='flex w-full'>
        <Button
          variant='outline'
          className='min-w-0 flex-1 justify-start rounded-r-none border-r-0 aria-disabled:opacity-50 focus-visible:z-10'
          aria-disabled={busy || undefined}
          onClick={() =>
            run(() => exportAsTextFile(formatDiagramText(input, settings)), 'Downloaded')
          }
        >
          {busy ? (
            <Loader2 className='animate-spin' />
          ) : status.type === 'done' ? (
            <Check />
          ) : (
            <FileText />
          )}
          {status.type === 'done' ? status.label : 'Download text file'}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant='outline'
                size='icon'
                aria-label='More text file download options'
                className='rounded-l-none focus-visible:z-10'
                disabled={busy}
              />
            }
          >
            <ChevronDown className='text-muted-foreground' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-64'>
            <DropdownMenuItem
              className='flex-col items-start gap-0'
              onClick={() =>
                run(() => exportAsTextFile(formatDiagramText(input, settings)), 'Downloaded')
              }
            >
              <span className='font-medium'>Download with settings</span>
              <span className='text-muted-foreground text-xs'>
                Includes changed settings in a header comment
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem
              className='flex-col items-start gap-0'
              onClick={() => run(() => exportAsTextFile(input), 'Downloaded')}
            >
              <span className='font-medium'>Download without settings</span>
              <span className='text-muted-foreground text-xs'>
                Diagram content only, no settings header
              </span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ActionStatusMessage status={status} />
    </div>
  );
}

export function ExportTab() {
  const {settings, diagram, svgRef} = useSankey();
  const [chosenScale, setScale] = useState(2);
  const hasDiagram = diagram.flows.length > 0;
  const {canvasWidth, canvasHeight} = settings;
  const fits = (scale: number) => fitsPng(canvasWidth * scale, canvasHeight * scale);
  // The canvas can grow after a scale was chosen, then the largest one that still works is used.
  const factor = fits(chosenScale) ? chosenScale : (SCALES.findLast(fits) ?? 0);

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

      <PanelSection title='Image'>
        <div className='flex items-center justify-between gap-2'>
          <span className='text-sm font-medium' id='export-scale'>
            PNG scale
          </span>
          <ToggleGroup
            aria-labelledby='export-scale'
            spacing={0}
            variant='outline'
            value={[String(factor)]}
            onValueChange={([next]) => next && setScale(Number(next))}
          >
            {SCALES.map((value) => (
              <ToggleGroupItem
                key={value}
                value={String(value)}
                disabled={!fits(value)}
                className='aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary w-10'
              >
                {value}×
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <p className='text-muted-foreground -mt-1 text-xs tabular-nums'>
          {factor === 0
            ? `${canvasWidth} × ${canvasHeight} pixels is too large for a PNG. Choose a smaller canvas.`
            : `${canvasWidth * factor} × ${canvasHeight * factor} pixels`}
          {factor !== 0 && !SCALES.every(fits) && '. Larger scales are too big for browsers.'}
        </p>
        <ActionButton
          icon={ImageDown}
          doneLabel='Downloaded'
          disabled={!hasDiagram || factor === 0}
          onAction={withSvg((svg) => exportAsPNG(svg, factor))}
        >
          Download PNG
        </ActionButton>
        {typeof ClipboardItem !== 'undefined' && hasClipboard() && (
          <ActionButton
            icon={Copy}
            doneLabel='Image copied'
            variant='outline'
            disabled={!hasDiagram || factor === 0}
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
      </PanelSection>

      <PanelSection title='Share'>
        <ShareLink />
      </PanelSection>

      <PanelSection title='Data'>
        <DownloadTextAction />
      </PanelSection>

      <PanelSection title='Citation'>
        <CiteAction />
        <div className='text-muted-foreground text-xs'>
          <Citation />
        </div>
      </PanelSection>
    </div>
  );
}

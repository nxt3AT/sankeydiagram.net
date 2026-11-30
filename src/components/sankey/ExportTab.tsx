import {useState} from 'react';
import {Copy, Download, Link, Image} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useSankey} from '@/lib/sankey-context';
import {exportAsPNG, exportAsSVG, exportAsTextFile, generateShareLink} from '@/lib/sankey-export';

export function ExportTab() {
  const {input, settings, svgRef} = useSankey();
  const [shareLinkCopied, setShareLinkCopied] = useState(false);

  async function handleExportPNG() {
    const svg = svgRef.current;
    if (!svg) return;
    await exportAsPNG(svg, settings.canvasWidth, settings.canvasHeight);
  }

  function handleExportSVG() {
    const svg = svgRef.current;
    if (!svg) return;
    exportAsSVG(svg);
  }

  function handleExportText() {
    exportAsTextFile(input);
  }

  async function handleShareLink() {
    const url = generateShareLink(input, settings);
    await navigator.clipboard.writeText(url);
    setShareLinkCopied(true);
    setTimeout(() => setShareLinkCopied(false), 2000);
  }

  return (
    <div className='flex flex-col gap-1'>
      <Button onClick={handleExportPNG}>
        <Image data-icon='inline-start' className={'size-4'} />
        Download as PNG
      </Button>

      <Button onClick={handleExportSVG}>
        <Download data-icon='inline-start' className={'size-4'} />
        Download as SVG
      </Button>

      <Button onClick={handleShareLink}>
        {shareLinkCopied ? (
          <Copy data-icon='inline-start' className={'size-4'} />
        ) : (
          <Link data-icon='inline-start' className={'size-4'} />
        )}
        Copy Share Link
      </Button>

      <Button onClick={handleExportText}>
        <Download data-icon='inline-start' className={'size-4'} />
        Download as Text File
      </Button>
    </div>
  );
}

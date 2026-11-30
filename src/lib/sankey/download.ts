function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function serializeSvg(svg: SVGSVGElement): string {
  const markup = new XMLSerializer().serializeToString(svg);
  return markup.includes('xmlns')
    ? markup
    : markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
}

export function exportAsSVG(svg: SVGSVGElement): void {
  downloadBlob(
    new Blob([serializeSvg(svg)], {type: 'image/svg+xml;charset=utf-8'}),
    'sankey-diagram.svg',
  );
}

export function exportAsTextFile(input: string): void {
  downloadBlob(new Blob([input], {type: 'text/plain;charset=utf-8'}), 'sankey-diagram.txt');
}

export async function exportAsPNG(
  svg: SVGSVGElement,
  width: number,
  height: number,
): Promise<void> {
  const svgBlob = new Blob([serializeSvg(svg)], {type: 'image/svg+xml;charset=utf-8'});
  const url = URL.createObjectURL(svgBlob);
  try {
    const image = new Image(width, height);
    image.src = url;
    await image.decode();

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get canvas 2D context');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('Failed to create PNG');
    downloadBlob(png, 'sankey-diagram.png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

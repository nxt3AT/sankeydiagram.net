import {globSync, readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {diagramSvg} from '@/components/content/diagram-images.server';
import {HOME_EXAMPLES, TUTORIAL_EXAMPLE} from '@/content/home-examples';
import {diagramPath, mdxDiagramPaths} from '@/content/paths';

describe('diagram images', () => {
  it('keeps the public URL when the input or position in the guide changes', () => {
    const source = `<SankeyExample imageName="other" input={'A [1] B'} />
      <SankeyExample input={'A [2] B'} imageName='monthly-budget' />`;
    expect(mdxDiagramPaths(source, 'guide.mdx')).toEqual([
      '/images/diagrams/other.svg',
      '/images/diagrams/monthly-budget.svg',
    ]);
  });

  it('rejects missing and unsafe image names', () => {
    expect(() => mdxDiagramPaths('<SankeyExample input={input} />', 'guide.mdx')).toThrow(
      'guide.mdx',
    );
    expect(() => diagramPath('../other')).toThrow();
    expect(diagramSvg('/images/diagrams/unknown.svg')).toBeUndefined();
  });

  const paths = [
    ...[TUTORIAL_EXAMPLE, ...HOME_EXAMPLES].map(({id}) => diagramPath(id)),
    ...globSync('content/**/*.mdx').flatMap((file) =>
      mdxDiagramPaths(readFileSync(file, 'utf8'), file),
    ),
  ];

  it.each(paths)('renders %s as a standalone diagram with embedded fonts', (path) => {
    const svg = new DOMParser().parseFromString(
      diagramSvg(path) ?? '',
      'image/svg+xml',
    ).documentElement;
    expect(svg.localName).toBe('svg');
    expect(svg.getAttribute('aria-label')).toBeTruthy();
    expect(svg.getAttribute('viewBox')).toBe(`0 0 1200 ${svg.getAttribute('height')}`);
    expect(svg.querySelector('path')).not.toBeNull();
    expect(svg.querySelector('style')?.textContent).toContain('data:font/woff2;base64,');
  });
});

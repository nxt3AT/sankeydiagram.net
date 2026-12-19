import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';
import {MDXContent} from '@content-collections/mdx/react';
import {allBodies} from 'content-collections';
import type {SankeyExampleProps} from '@/components/content/SankeyExample';
import {SankeySvg} from '@/components/sankey/SankeySvg';
import {staticSettings} from '@/content/diagram';
import {HOME_EXAMPLES, TUTORIAL_EXAMPLE} from '@/content/home-examples';
import {diagramPath} from '@/content/paths';
import {templates} from '@/content/templates';
import {fontFaceCss, parseSubsets, subsetsFor} from '@/lib/sankey/font-subsets';
import {parseDiagram} from '@/lib/sankey/parser';
import {placeScene, prepareScene} from '@/lib/sankey/render/scene';

type Diagram = Pick<SankeyExampleProps, 'input' | 'settings' | 'alt'> & {preview?: boolean};

/** Read the actual props from compiled MDX, including any expressions in input and settings. */
function collectDiagrams() {
  const diagrams = new Map<string, Diagram>();
  function add(imageName: string, diagram: Diagram) {
    const path = diagramPath(imageName);
    if (diagrams.has(path)) throw new Error(`Duplicate Sankey image: ${path}`);
    diagrams.set(path, diagram);
  }
  for (const example of [TUTORIAL_EXAMPLE, ...HOME_EXAMPLES]) add(example.imageName, example);
  for (const {imageName, input, title} of templates) {
    add(imageName, {input, alt: title, preview: true});
  }

  const components = {
    SankeyExample({imageName, ...diagram}: SankeyExampleProps) {
      add(imageName, diagram);
      return null;
    },
    ColorCount: () => null,
    ColorTable: () => null,
    TemplateGallery: () => null,
  };
  for (const {mdx} of allBodies) {
    renderToStaticMarkup(<MDXContent code={mdx} components={components} />);
  }
  return diagrams;
}

const diagrams = collectDiagrams();
const resolve = createRequire(import.meta.url).resolve;
const subsets = parseSubsets(readFileSync(resolve('@fontsource-variable/geist/wght.css'), 'utf8'));

/** SVG images cannot inherit the page's fonts. Embed only the subsets the labels use. */
export function diagramSvg(path: string) {
  const diagram = diagrams.get(path);
  if (!diagram) return;
  const settings = staticSettings(diagram.settings, diagram.preview);
  const scene = placeScene(prepareScene(parseDiagram(diagram.input), settings), settings);
  const text =
    scene.nodes.map(({label}) => label.lines.join('') + label.value).join('') +
    (scene.watermark ? 'SankeyDiagram.net' : '');
  const fontCss = subsetsFor(text, subsets)
    .map(({file, range}) => {
      const data = readFileSync(resolve(`@fontsource-variable/geist/files/${file}`), 'base64');
      return fontFaceCss(range, `data:font/woff2;base64,${data}`);
    })
    .join('');
  return renderToStaticMarkup(<SankeySvg scene={scene} label={diagram.alt} fontCss={fontCss} />);
}

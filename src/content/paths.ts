/** `how-to/create.mdx` -> `/how-to/create`, `how-to/index.mdx` -> `/how-to` */
export function urlPathFromFile(file: string) {
  return '/' + file.replace(/\.mdx$/, '').replace(/(^|\/)index$/, '');
}

/** `/a/b/c` -> `['/a', '/a/b']` */
export function parentPaths(path: string) {
  const segments = path.split('/').slice(1, -1);
  return segments.map((_, i) => '/' + segments.slice(0, i + 1).join('/'));
}

/** Public image URLs survive edits to the diagram, caption, and page order. */
export function diagramPath(imageName: string) {
  if (!imageName || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(imageName)) {
    throw new Error(`Invalid Sankey image name: ${imageName}`);
  }
  return `/images/diagrams/${imageName}.svg`;
}

/** Vite needs the image paths before MDX compilation. Only the name must be a literal. */
export function mdxDiagramPaths(source: string, file: string) {
  return [...source.matchAll(/<SankeyExample\b[\s\S]*?\/>/g)].map(([block]) => {
    const imageName = block.match(/\simageName\s*=\s*["']([^"']+)["']/)?.[1];
    if (!imageName) throw new Error(`Missing SankeyExample imageName in ${file}`);
    return diagramPath(imageName);
  });
}

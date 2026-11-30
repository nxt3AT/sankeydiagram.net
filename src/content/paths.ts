/** `how-to/create.mdx` -> `/how-to/create`, `how-to/index.mdx` -> `/how-to` */
export function urlPathFromFile(file: string) {
  return '/' + file.replace(/\.mdx$/, '').replace(/(^|\/)index$/, '');
}

/** `/a/b/c` -> `['/a', '/a/b']` */
export function parentPaths(path: string) {
  const segments = path.split('/').slice(1, -1);
  return segments.map((_, i) => '/' + segments.slice(0, i + 1).join('/'));
}

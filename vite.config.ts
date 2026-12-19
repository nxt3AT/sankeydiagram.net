import {globSync, readFileSync} from 'node:fs';
import {defineConfig} from 'vite';
import {devtools} from '@tanstack/devtools-vite';
import contentCollections from '@content-collections/vite';
import {tanstackStart} from '@tanstack/react-start/plugin/vite';
import babel from '@rolldown/plugin-babel';
import viteReact, {reactCompilerPreset} from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {HOME_EXAMPLES, TUTORIAL_EXAMPLE} from './src/content/home-examples.ts';
import {templates} from './src/content/templates.ts';
import {diagramPath, mdxDiagramPaths, parentPaths, urlPathFromFile} from './src/content/paths.ts';

const contentFiles = globSync('**/*.mdx', {cwd: 'content'});
const contentPaths = contentFiles.map(urlPathFromFile);
const diagramPaths = [
  ...[TUTORIAL_EXAMPLE, ...HOME_EXAMPLES, ...templates].map(({imageName}) =>
    diagramPath(imageName),
  ),
  ...contentFiles.flatMap((file) => mdxDiagramPaths(readFileSync(`content/${file}`, 'utf8'), file)),
];

const {version} = JSON.parse(readFileSync('package.json', 'utf8')) as {version: string};

const config = defineConfig({
  define: {__APP_VERSION__: JSON.stringify(version)},
  resolve: {
    tsconfigPaths: true,
  },
  // Use IPv4 loopback for prerendering when localhost resolves differently for listen and fetch in Docker. (can be removed when https://github.com/TanStack/router/issues/6275 is fixed)
  preview: {host: '127.0.0.1'},
  plugins: [
    devtools(),
    contentCollections(),
    tailwindcss(),
    tanstackStart({
      client: {entry: './client.tsx'},
      prerender: {
        enabled: true,
        autoSubfolderIndex: false,
        crawlLinks: false,
      },
      pages: [
        ...[...new Set([...contentPaths, ...contentPaths.flatMap(parentPaths)])].map((path) => ({
          path,
        })),
        ...diagramPaths.map((path) => ({path})),
        {path: '/sitemap.xml'},
        {path: '/robots.txt'},
        {path: '/404', prerender: {outputPath: '/404.html'}},
      ],
    }),
    viteReact(),
    babel({presets: [reactCompilerPreset()]}),
  ],
});

export default config;

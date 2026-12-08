import {globSync, readFileSync} from 'node:fs';
import {defineConfig} from 'vite';
import {devtools} from '@tanstack/devtools-vite';
import contentCollections from '@content-collections/vite';
import {tanstackStart} from '@tanstack/react-start/plugin/vite';
import babel from '@rolldown/plugin-babel';
import viteReact, {reactCompilerPreset} from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {parentPaths, urlPathFromFile} from './src/content/paths.ts';

const contentPaths = globSync('**/*.mdx', {cwd: 'content'}).map(urlPathFromFile);

const {version} = JSON.parse(readFileSync('package.json', 'utf8')) as {version: string};

const config = defineConfig({
  define: {__APP_VERSION__: JSON.stringify(version)},
  resolve: {
    tsconfigPaths: true,
  },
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

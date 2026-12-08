import {defineCollection, defineConfig} from '@content-collections/core';
import {compileMDX} from '@content-collections/mdx';
import remarkGfm from 'remark-gfm';
import {z} from 'zod';
import {urlPathFromFile} from './src/content/paths.ts';

/** Page metadata for navigation, link lists and the sitemap; bodies live in `bodies` so they stay out of the entry bundle. */
const pages = defineCollection({
  name: 'pages',
  directory: 'content',
  include: '**/*.mdx',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    /** Short plain blurb for link lists; falls back to the description. */
    summary: z.string().optional(),
    published: z.iso.date().optional(),
    updated: z.iso.date().optional(),
    lang: z.string().default('en'),
    translations: z.record(z.string(), z.string().startsWith('/')).optional(),
    noindex: z.boolean().default(false),
    nav: z.object({label: z.string(), order: z.number()}).optional(),
    /** On a section's `index.mdx`: list its pages and header menu newest first instead of by `nav.order`. */
    sort: z.literal('newest').optional(),
    image: z.string().startsWith('/').optional(),
    content: z.string(),
  }),
  transform: ({content: _content, _meta, ...page}) => ({
    ...page,
    path: urlPathFromFile(_meta.filePath),
  }),
});

const bodies = defineCollection({
  name: 'bodies',
  directory: 'content',
  include: '**/*.mdx',
  schema: z.object({content: z.string()}),
  transform: async (page, context) => ({
    path: urlPathFromFile(page._meta.filePath),
    mdx: await compileMDX(context, page, {remarkPlugins: [remarkGfm]}),
  }),
});

export default defineConfig({content: [pages, bodies]});

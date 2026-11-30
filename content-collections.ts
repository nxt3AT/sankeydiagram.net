import {defineCollection, defineConfig} from '@content-collections/core';
import {compileMDX} from '@content-collections/mdx';
import remarkGfm from 'remark-gfm';
import {z} from 'zod';
import {urlPathFromFile} from './src/content/paths';

const pages = defineCollection({
  name: 'pages',
  directory: 'content',
  include: '**/*.mdx',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    published: z.iso.date().optional(),
    updated: z.iso.date().optional(),
    lang: z.string().default('en'),
    translations: z.record(z.string(), z.string().startsWith('/')).optional(),
    noindex: z.boolean().default(false),
    nav: z.object({label: z.string(), order: z.number()}).optional(),
    image: z.string().startsWith('/').optional(),
    content: z.string(),
  }),
  transform: async ({content, ...page}, context) => ({
    ...page,
    path: urlPathFromFile(page._meta.filePath),
    mdx: await compileMDX(context, {...page, content}, {remarkPlugins: [remarkGfm]}),
  }),
});

export default defineConfig({content: [pages]});

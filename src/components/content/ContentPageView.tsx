import {createContext, use} from 'react';
import type {ComponentProps} from 'react';
import {Link} from '@tanstack/react-router';
import {MDXContent} from '@content-collections/mdx/react';
import {allBodies} from 'content-collections';
import {ColorCount, ColorTable} from '@/components/content/ColorTable';
import {ContentLayout} from '@/components/content/ContentLayout';
import {EditorCallToAction} from '@/components/content/EditorCallToAction';
import {PageHeader} from '@/components/content/PageHeader';
import {PageList} from '@/components/content/PageList';
import {SankeyExample} from '@/components/content/SankeyExample';
import {TemplateGallery} from '@/components/content/TemplateGallery';
import type {ContentPage} from '@/content/pages';

const bodiesByPath = new Map(allBodies.map(({path, mdx}) => [path, mdx]));

const SHARE_LINK = /^(?:https:\/\/sankeydiagram\.net)?\/\?content=/;

/** Site-internal links navigate client-side; everything else, including links with a query, stays a plain anchor. */
function MdxLink({href = '', rel, ...props}: ComponentProps<'a'>) {
  const isInternal = href.startsWith('/') && !href.startsWith('//') && !href.includes('?');
  if (!isInternal) {
    const linkRel =
      SHARE_LINK.test(href) && !rel?.split(/\s+/).includes('nofollow')
        ? [rel, 'nofollow'].filter(Boolean).join(' ')
        : rel;
    return <a href={href} rel={linkRel} {...props} />;
  }
  const [path, hash] = href.split('#');
  return path === '/' ? (
    <Link to='/' hash={hash} rel={rel} {...props} />
  ) : (
    <Link to='/$' params={{_splat: path.slice(1)}} hash={hash} rel={rel} {...props} />
  );
}

const PageContext = createContext<ContentPage | null>(null);

/** The body's `# heading` becomes the page header, which also shows the page's section and dates. */
function MdxHeading(props: ComponentProps<'h1'>) {
  const page = use(PageContext);
  return page ? <PageHeader page={page} {...props} /> : <h1 {...props} />;
}

const mdxComponents = {
  a: MdxLink,
  h1: MdxHeading,
  ColorCount,
  ColorTable,
  SankeyExample,
  TemplateGallery,
};

export function ContentPageView({page}: {page: ContentPage}) {
  const body = bodiesByPath.get(page.path);
  return (
    <ContentLayout>
      <article className='prose'>
        {body ? (
          <PageContext value={page}>
            <MDXContent code={body} components={mdxComponents} />
          </PageContext>
        ) : (
          <>
            <PageHeader page={page}>{page.title}</PageHeader>
            <p>{page.description}</p>
          </>
        )}
        {page.children.length > 0 && (
          <PageList pages={page.children} dated={page.sort === 'newest'} />
        )}
      </article>
      <EditorCallToAction lang={page.lang} />
    </ContentLayout>
  );
}

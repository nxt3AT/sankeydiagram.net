import type {ComponentProps} from 'react';
import {Link} from '@tanstack/react-router';
import {MDXContent} from '@content-collections/mdx/react';
import {allBodies} from 'content-collections';
import {ColorCount, ColorTable} from '@/components/content/ColorTable';
import {ContentLayout} from '@/components/content/ContentLayout';
import {EditorCallToAction} from '@/components/content/EditorCallToAction';
import {SankeyExample} from '@/components/content/SankeyExample';
import type {ContentPage} from '@/content/pages';

const bodiesByPath = new Map(allBodies.map(({path, mdx}) => [path, mdx]));

/** Site-internal links navigate client-side; everything else, including links with a query, stays a plain anchor. */
function MdxLink({href = '', ...props}: ComponentProps<'a'>) {
  const isInternal = href.startsWith('/') && !href.startsWith('//') && !href.includes('?');
  if (!isInternal) return <a href={href} {...props} />;
  const [path, hash] = href.split('#');
  return path === '/' ? (
    <Link to='/' hash={hash} {...props} />
  ) : (
    <Link to='/$' params={{_splat: path.slice(1)}} hash={hash} {...props} />
  );
}

const mdxComponents = {a: MdxLink, ColorCount, ColorTable, SankeyExample};

export function ContentPageView({page}: {page: ContentPage}) {
  const body = bodiesByPath.get(page.path);
  return (
    <ContentLayout>
      <article className='prose max-w-none prose-code:before:content-none prose-code:after:content-none'>
        {body ? <MDXContent code={body} components={mdxComponents} /> : <h1>{page.title}</h1>}
        {page.children.length > 0 && (
          <ul>
            {page.children.map((child) => (
              <li key={child.path}>
                <Link to='/$' params={{_splat: child.path.slice(1)}} lang={child.lang}>
                  {child.title}
                </Link>
                {' – '}
                {child.description}
              </li>
            ))}
          </ul>
        )}
      </article>
      <EditorCallToAction lang={page.lang} />
    </ContentLayout>
  );
}

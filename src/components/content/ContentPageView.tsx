import {Link} from '@tanstack/react-router';
import {MDXContent} from '@content-collections/mdx/react';
import {ColorCount, ColorTable} from '@/components/content/ColorTable';
import {ContentLayout} from '@/components/content/ContentLayout';
import {EditorCallToAction} from '@/components/content/EditorCallToAction';
import {SankeyExample} from '@/components/content/SankeyExample';
import type {ContentPage} from '@/content/pages';

const mdxComponents = {ColorCount, ColorTable, SankeyExample};

export function ContentPageView({page}: {page: ContentPage}) {
  return (
    <ContentLayout>
      <article className='prose max-w-none'>
        {page.mdx ? (
          <MDXContent code={page.mdx} components={mdxComponents} />
        ) : (
          <h1>{page.title}</h1>
        )}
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

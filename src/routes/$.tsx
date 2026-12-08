import {createFileRoute, notFound} from '@tanstack/react-router';
import {ContentPageView} from '@/components/content/ContentPageView';
import {alternatesOf, resolvePage} from '@/content/pages';
import {pageHead, pageTitle} from '@/seo';

export const Route = createFileRoute('/$')({
  loader: ({params}) => {
    const page = resolvePage('/' + params._splat);
    if (!page) throw notFound();
    return page;
  },
  head: ({loaderData: page}) =>
    page
      ? pageHead({
          ...page,
          title: pageTitle(page.title),
          headline: page.title,
          alternates: alternatesOf(page),
          jsonLd: !page.generated && !page.noindex ? 'Article' : undefined,
        })
      : {},
  component: RouteComponent,
});

function RouteComponent() {
  const page = Route.useLoaderData();
  return <ContentPageView page={page} />;
}

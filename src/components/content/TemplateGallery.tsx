import {Link} from '@tanstack/react-router';
import {ArrowRight} from 'lucide-react';
import {StaticSankey} from '@/components/sankey/StaticSankey';
import {buttonVariants} from '@/components/ui/button';
import {exampleInput, starterBudget} from '@/lib/sankey/examples';
import {buildShareUrl} from '@/lib/sankey/share-link';

const templates = [
  {
    title: 'Monthly household budget',
    description:
      'Split salary and freelance income between bills, everyday spending and two savings goals.',
    input: exampleInput('budget'),
    settings: {prefix: '$'},
    guide: 'Budget guide',
    _splat: 'how-to/sankey-diagram-budget-guide',
  },
  {
    title: 'Business income statement',
    description:
      'Trace product, subscription and service revenue through operating costs and taxes to net income.',
    input: exampleInput('income-statement'),
    settings: {prefix: '$', suffix: 'M'},
    guide: 'Revenue guide',
    _splat: 'how-to/business-revenue-sankey-template',
  },
  {
    title: 'Energy flows',
    description:
      'Follow fuels and renewables through the energy system to compare useful energy with losses in TWh.',
    input: exampleInput('energy'),
    settings: {suffix: ' TWh'},
    guide: 'Reading flows',
    _splat: 'how-to/what-is-a-sankey-diagram',
  },
  {
    title: 'Job search funnel',
    description:
      'Track applications by source and see how many lead to interviews, offers and acceptances.',
    input: exampleInput('job-search'),
    guide: 'Job tracker guide',
    _splat: 'how-to/job-application-tracker-sankey',
  },
  {
    title: 'Website traffic',
    description:
      'Connect traffic sources to landing pages and see where visitors leave, sign up or start a trial.',
    input: exampleInput('traffic'),
    guide: 'Show percentages',
    _splat: 'how-to/create-a-sankey-diagram',
    hash: 'percentages',
  },
  {
    title: 'Simple starter budget',
    description:
      'Start with seven lines. Change rent or food costs and watch the remaining savings update.',
    input: starterBudget,
    settings: {canvasWidth: 1600, canvasHeight: 720},
    guide: 'Editor basics',
    _splat: 'how-to/create-a-sankey-diagram',
  },
];

export function TemplateGallery() {
  return (
    <div className='breakout not-prose my-8 grid gap-6 md:grid-cols-2'>
      {templates.map(({title, description, input, settings, guide, _splat, hash}) => (
        <section
          key={title}
          className='bg-card flex min-w-0 flex-col overflow-hidden rounded-xl border shadow-sm'
        >
          <div className='border-b bg-white p-3'>
            <StaticSankey preview input={input} label={title} />
          </div>
          <div className='flex flex-1 flex-col p-4 sm:p-5'>
            <h2 className='text-xl font-semibold tracking-tight'>{title}</h2>
            <p className='text-muted-foreground mt-1.5 mb-5 text-sm leading-relaxed'>
              {description}
            </p>
            <div className='mt-auto flex flex-wrap items-center gap-x-4 gap-y-3'>
              <a
                href={buildShareUrl(input, {separators: true, ...settings})}
                rel='nofollow'
                className={buttonVariants({size: 'lg'})}
              >
                Open in editor<span className='sr-only'> – {title}</span>
                <ArrowRight aria-hidden />
              </a>
              <Link
                to='/$'
                params={{_splat}}
                hash={hash}
                className='text-link text-sm font-medium underline-offset-4 hover:underline'
              >
                {guide}
              </Link>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

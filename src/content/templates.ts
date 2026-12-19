import {exampleInput, starterBudget} from '../lib/sankey/examples.ts';

export const templates = [
  {
    title: 'Monthly household budget',
    imageName: 'household-budget-sankey-template',
    description:
      'Split salary and freelance income between bills, everyday spending and two savings goals.',
    input: exampleInput('budget'),
    settings: {prefix: '$'},
    guide: 'Budget guide',
    _splat: 'how-to/sankey-diagram-budget-guide',
  },
  {
    title: 'Business income statement',
    imageName: 'income-statement-sankey-template',
    description:
      'Trace product, subscription and service revenue through operating costs and taxes to net income.',
    input: exampleInput('income-statement'),
    settings: {prefix: '$', suffix: 'M'},
    guide: 'Revenue guide',
    _splat: 'how-to/business-revenue-sankey-template',
  },
  {
    title: 'Energy flows',
    imageName: 'energy-flow-sankey-template',
    description:
      'Follow fuels and renewables through the energy system to compare useful energy with losses in TWh.',
    input: exampleInput('energy'),
    settings: {suffix: ' TWh'},
    guide: 'Reading flows',
    _splat: 'how-to/what-is-a-sankey-diagram',
  },
  {
    title: 'Job search funnel',
    imageName: 'job-search-funnel-sankey-template',
    description:
      'Track applications by source and see how many lead to interviews, offers and acceptances.',
    input: exampleInput('job-search'),
    guide: 'Job tracker guide',
    _splat: 'how-to/job-application-tracker-sankey',
  },
  {
    title: 'Website traffic',
    imageName: 'website-traffic-sankey-template',
    description:
      'Connect traffic sources to landing pages and see where visitors leave, sign up or start a trial.',
    input: exampleInput('traffic'),
    guide: 'Show percentages',
    _splat: 'how-to/create-a-sankey-diagram',
    hash: 'percentages',
  },
  {
    title: 'Simple starter budget',
    imageName: 'simple-budget-sankey-template',
    description:
      'Start with seven lines. Change rent or food costs and watch the remaining savings update.',
    input: starterBudget,
    settings: {canvasWidth: 1600, canvasHeight: 720},
    guide: 'Editor basics',
    _splat: 'how-to/create-a-sankey-diagram',
  },
];

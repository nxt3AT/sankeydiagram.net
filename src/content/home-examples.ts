import {exampleInput, starterBudget} from '../lib/sankey/examples.ts';
import type {SankeySettings} from '@/lib/sankey/settings';

export interface HomeExample {
  id: string;
  imageName: string;
  title: string;
  description: string;
  input: string;
  settings?: Partial<SankeySettings>;
  alt: string;
}

export const TUTORIAL_EXAMPLE: HomeExample = {
  id: 'tutorial-budget',
  imageName: 'simple-budget-sankey-diagram',
  title: 'Working starter example',
  description:
    'Seven lines combining fixed amounts, math in parentheses, [?], [fill], and a custom flow color.',
  input: starterBudget,
  settings: {separators: true, canvasWidth: 1600, canvasHeight: 720},
  alt: 'Sankey diagram of a monthly budget: salary of 3,000 and freelance income of 750 flow into Budget, which splits into 1,200 Rent, 550 Food (400 Groceries and 150 Restaurants), and 2,000 Savings',
};

export const HOME_EXAMPLES: readonly HomeExample[] = [
  {
    id: 'personal-finance',
    imageName: 'personal-finance-sankey-diagram',
    title: 'Personal finance',
    description:
      'Monthly household budget showing how income splits into housing, living costs, transport, and savings, with [?] and [fill] computing totals automatically.',
    input: exampleInput('budget'),
    settings: {prefix: '$', separators: true},
    alt: 'Sankey diagram of a monthly household budget: salary, freelance income, and interest flow into Income, then split into Housing, Living, Transport, and Savings',
  },
  {
    id: 'energy-flows',
    imageName: 'energy-flow-sankey-diagram',
    title: 'Energy flows',
    description:
      'Primary energy sources moving through electricity, heating, transport, and industry into homes, useful energy, and losses.',
    input: exampleInput('energy'),
    settings: {suffix: ' TWh', separators: true},
    alt: 'Sankey diagram of energy flows in TWh: coal, gas, nuclear, renewables, and oil flow through electricity, heating, transport, and industry into homes, useful energy, losses, and waste heat',
  },
  {
    id: 'business-revenue',
    imageName: 'business-revenue-sankey-diagram',
    title: 'Business revenue',
    description:
      'Company income statement in millions of dollars, from revenue streams through gross profit and operating expenses down to net income.',
    input: exampleInput('income-statement'),
    settings: {prefix: '$', suffix: 'M', separators: true},
    alt: 'Sankey diagram of a company income statement in million dollars: products, subscriptions, and services flow into Revenue, splitting into cost of revenue, gross profit, operating expenses, operating profit, interest, taxes, and net income',
  },
];

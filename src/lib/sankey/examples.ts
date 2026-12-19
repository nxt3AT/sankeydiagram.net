export interface Example {
  id: string;
  title: string;
  description: string;
  input: string;
}

export const examples: readonly Example[] = [
  {
    id: 'budget',
    title: 'Personal budget',
    description: 'Income, spending and savings; [?] and [fill] do the sums.',
    input: `// Monthly household budget
Salary [2900] Income
Freelance [(3*250)] Income
Interest [20] Income

Income [1500] Housing
Income [?] Living
Income [420] Transport
Income [fill] Savings

Housing [1250] Rent
Housing [250] Utilities
Living [520] Groceries
Living [260] Eating out
Living [190] Fun
Transport [240] Car
Transport [180] Public transport

Savings [450] Index funds
Savings [fill] Emergency fund

Income [#2563eb]
Savings [#16a34a]`,
  },
  {
    id: 'income-statement',
    title: 'Company income statement',
    description: 'From revenue to net income, in $ millions.',
    input: `// Income statement, in $ millions
Products [820] Revenue
Subscriptions [540] Revenue
Services [190] Revenue

Revenue [610] Cost of revenue [#ef4444]
Revenue [fill] Gross profit [#16a34a]

Gross profit [?] Operating expenses [#f59e0b]
Operating expenses [310] R&D
Operating expenses [260] Sales & marketing
Operating expenses [120] General & admin
Gross profit [fill] Operating profit

Operating profit [45] Interest [#ef4444]
Operating profit [55] Taxes [#ef4444]
Operating profit [fill] Net income [#16a34a]`,
  },
  {
    id: 'energy',
    title: 'Energy flow',
    description: 'Primary energy to useful energy and losses, in TWh.',
    input: `// From primary energy to end use, in TWh
Coal [120] Electricity
Gas [150] Electricity
Nuclear [90] Electricity
Renewables [150] Electricity
Gas [120] Heating
Gas [70] Industry
Oil [340] Transport
Oil [60] Industry

Electricity [170] Industry
Electricity [190] Homes
Electricity [20] Transport
Electricity [fill] Losses [#9ca3af]
Heating [100] Homes
Heating [fill] Losses

Transport [90] Useful energy [#16a34a]
Transport [fill] Waste heat [#9ca3af]
Industry [210] Useful energy
Industry [fill] Waste heat
Homes [230] Useful energy
Homes [fill] Waste heat`,
  },
  {
    id: 'job-search',
    title: 'Job search funnel',
    description: 'Where applications come from and where they end.',
    input: `// Job search, from application to offer
Job boards [60] Applications
Recruiters [20] Applications
Referrals [15] Applications
Cold outreach [25] Applications

Applications [22] Rejected [#ef4444]
Applications [30] Phone screen
Applications [fill] No response [#9ca3af]

Phone screen [12] Rejected
Phone screen [fill] Interview

Interview [9] Rejected
Interview [4] Withdrew [#f59e0b]
Interview [fill] Offer

Offer [2] Declined [#f59e0b]
Offer [fill] Accepted [#16a34a]`,
  },
  {
    id: 'traffic',
    title: 'Website traffic',
    description: 'Channels, landing pages and what visitors do.',
    input: `// Monthly website visitors
Organic search [18200] Visits
Direct [6400] Visits
Paid ads [3900] Visits
Social [4100] Visits
Email [2300] Visits
Referral [1800] Visits

Visits [15200] Blog
Visits [11800] Home page
Visits [5200] Pricing
Visits [fill] Docs

Blog [610] Signed up
Blog [fill] Bounced [#9ca3af]
Home page [420] Signed up
Home page [fill] Bounced
Pricing [380] Started trial
Pricing [fill] Bounced
Docs [190] Signed up
Docs [fill] Bounced

Signed up [(1220*0.35)] Started trial
Started trial [145] Paid customer [#16a34a]`,
  },
];

export function exampleInput(id: string): string {
  const found = examples.find((example) => example.id === id);
  if (!found) throw new Error(`Missing built-in example "${id}"`);
  return found.input;
}

export const starterBudget = `Salary [3000] Budget
Freelance [(3*250)] Budget
Budget [1200] Rent
Budget [?] Food [#16a34a]
Food [400] Groceries
Food [150] Restaurants
Budget [fill] Savings`;

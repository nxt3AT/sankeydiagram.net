import {
  Download,
  GripVertical,
  Link2,
  Percent,
  Save,
  ShieldCheck,
  Sigma,
  Waves,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {GuideLinks} from '@/components/GuideLinks';

const FEATURES: {icon: LucideIcon; title: string; text: string}[] = [
  {
    icon: GripVertical,
    title: 'Drag & drop nodes',
    text: 'Move any node where you want it. Manual positions survive edits as long as the node exists.',
  },
  {
    icon: Sigma,
    title: 'Amounts that add up',
    text: 'Let [?] cover what a target still needs and [fill] take whatever is left of the source. Math in parentheses works too.',
  },
  {
    icon: Percent,
    title: 'Percentages',
    text: 'Show every value as an absolute number, a percentage of the total, or both.',
  },
  {
    icon: Waves,
    title: 'Gradient flows',
    text: 'Flows shade from their source color towards their target color, with palettes or colors of your own.',
  },
  {
    icon: Save,
    title: 'Auto-save',
    text: 'Your diagram and settings are saved in this browser as you work, and undoable when replaced.',
  },
  {
    icon: Download,
    title: 'PNG, SVG and links',
    text: 'Download a PNG at 1x to 3x or an SVG, copy the PNG to the clipboard, or share a link that opens your diagram.',
  },
  {
    icon: ShieldCheck,
    title: 'Private and free',
    text: 'No account, no upload. Everything is computed in your browser and the code is open source.',
  },
  {
    icon: Link2,
    title: 'Works with old links',
    text: 'Share links from earlier versions of SankeyDiagram.net still open.',
  },
];

const SYNTAX_EXAMPLE = `Salary [3000] Budget
Freelance [(3*250)] Budget
Budget [1200] Rent
Budget [?] Food [#16a34a]
Food [400] Groceries
Food [150] Restaurants
Budget [fill] Savings`;

export function HomeContent() {
  return (
    <div className='mx-auto flex w-full max-w-5xl flex-col gap-16 px-4 py-14 sm:py-20'>
      <section className='max-w-3xl'>
        <h1 className='text-3xl font-semibold tracking-tight text-balance sm:text-4xl'>
          Free Sankey Diagram Generator
        </h1>
        <p className='text-muted-foreground mt-4 text-lg leading-relaxed'>
          SankeyDiagram.net turns plain text into Sankey diagrams: flow charts where the width of
          each arrow shows how much moves from one place to another, like money in a budget, energy
          in a power grid or visitors on a website. You write one line per flow. It is free, needs
          no sign-up and runs in your browser.
        </p>
      </section>

      <section aria-labelledby='syntax' className='grid items-start gap-8 md:grid-cols-2'>
        <div>
          <h2 id='syntax' className='text-xl font-semibold tracking-tight'>
            The syntax
          </h2>
          <p className='text-muted-foreground mt-3 leading-relaxed'>
            Each line reads <code className='font-mono text-sm'>SOURCE [AMOUNT] TARGET</code>. Add a
            color in brackets after the target. Use <code className='font-mono text-sm'>[?]</code>{' '}
            for the amount the target still needs, or{' '}
            <code className='font-mono text-sm'>[fill]</code> for whatever is left of the source's
            incoming value. Lines starting with <code className='font-mono text-sm'>//</code> are
            comments.
          </p>
        </div>
        <pre className='bg-muted overflow-x-auto rounded-xl border p-4 font-mono text-sm leading-6'>
          {SYNTAX_EXAMPLE}
        </pre>
      </section>

      <section aria-labelledby='features'>
        <h2 id='features' className='text-xl font-semibold tracking-tight'>
          What you get
        </h2>
        <ul className='mt-6 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4'>
          {FEATURES.map(({icon: Icon, title, text}) => (
            <li key={title}>
              <Icon className='text-primary size-5' aria-hidden />
              <h3 className='mt-2 font-medium'>{title}</h3>
              <p className='text-muted-foreground mt-1 text-sm leading-relaxed'>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby='guides'>
        <h2 id='guides' className='text-xl font-semibold tracking-tight'>
          Guides and examples
        </h2>
        <GuideLinks className='mt-6 grid gap-6 sm:grid-cols-2' showSummaries />
      </section>

      <section aria-labelledby='attribution' className='max-w-3xl'>
        <h2 id='attribution' className='text-xl font-semibold tracking-tight'>
          Attribution
        </h2>
        <p className='text-muted-foreground mt-3 leading-relaxed'>
          You may use diagrams generated with this tool in any way. While not required, placing a
          link back to my tool is highly appreciated and helps me a lot!
        </p>
      </section>
    </div>
  );
}

import {Link} from '@tanstack/react-router';
import {
  ChevronRight,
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
import type {ReactNode} from 'react';
import {CopyButton} from '@/components/content/CopyButton';
import {GuideLinks} from '@/components/GuideLinks';
import {StaticSankey} from '@/components/sankey/StaticSankey';
import {buttonVariants} from '@/components/ui/button';
import {examples} from '@/lib/sankey/examples';
import {buildShareUrl} from '@/lib/sankey/share-link';
import type {SankeySettings} from '@/lib/sankey/settings';

export interface HomeExample {
  id: string;
  title: string;
  description: string;
  input: string;
  settings?: Partial<SankeySettings>;
  alt: string;
}

function exampleInput(id: string): string {
  const found = examples.find((example) => example.id === id);
  if (!found) throw new Error(`Missing built-in example "${id}"`);
  return found.input;
}

export const TUTORIAL_EXAMPLE: HomeExample = {
  id: 'tutorial-budget',
  title: 'Working starter example',
  description:
    'Seven lines combining fixed amounts, math in parentheses, [?], [fill], and a custom flow color.',
  input: `Salary [3000] Budget
Freelance [(3*250)] Budget
Budget [1200] Rent
Budget [?] Food [#16a34a]
Food [400] Groceries
Food [150] Restaurants
Budget [fill] Savings`,
  settings: {separators: true, canvasWidth: 1600, canvasHeight: 720},
  alt: 'Sankey diagram of a monthly budget: salary of 3,000 and freelance income of 750 flow into Budget, which splits into 1,200 Rent, 550 Food (400 Groceries and 150 Restaurants), and 2,000 Savings',
};

export const HOME_EXAMPLES: readonly HomeExample[] = [
  {
    id: 'personal-finance',
    title: 'Personal finance',
    description:
      'Monthly household budget showing how income splits into housing, living costs, transport, and savings, with [?] and [fill] computing totals automatically.',
    input: exampleInput('budget'),
    settings: {prefix: '$', separators: true},
    alt: 'Sankey diagram of a monthly household budget: salary, freelance income, and interest flow into Income, then split into Housing, Living, Transport, and Savings',
  },
  {
    id: 'energy-flows',
    title: 'Energy flows',
    description:
      'Primary energy sources moving through electricity, heating, transport, and industry into homes, useful energy, and losses.',
    input: exampleInput('energy'),
    settings: {suffix: ' TWh', separators: true},
    alt: 'Sankey diagram of energy flows in TWh: coal, gas, nuclear, renewables, and oil flow through electricity, heating, transport, and industry into homes, useful energy, losses, and waste heat',
  },
  {
    id: 'business-revenue',
    title: 'Business revenue',
    description:
      'Company income statement in millions of dollars, from revenue streams through gross profit and operating expenses down to net income.',
    input: exampleInput('income-statement'),
    settings: {prefix: '$', suffix: 'M', separators: true},
    alt: 'Sankey diagram of a company income statement in million dollars: products, subscriptions, and services flow into Revenue, splitting into cost of revenue, gross profit, operating expenses, operating profit, interest, taxes, and net income',
  },
];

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

const inlineLinkClass = 'text-link underline underline-offset-2';

function Code({children}: {children: string}) {
  return (
    <code className='bg-muted text-foreground rounded border px-1.5 py-0.5 font-mono text-[0.8125rem]'>
      {children}
    </code>
  );
}

function ExampleInputBlock({input}: {input: string}) {
  return (
    <div className='bg-muted rounded-lg border'>
      <div className='flex items-center justify-between gap-2 px-3 pt-2'>
        <span className='text-muted-foreground text-xs font-medium'>Diagram input</span>
        <CopyButton
          value={input}
          title='Copy input'
          className={buttonVariants({
            variant: 'outline',
            size: 'xs',
            className: 'cursor-copy hover:no-underline',
          })}
        >
          Copy
        </CopyButton>
      </div>
      <pre className='overflow-x-auto p-3 pt-2 font-mono text-[0.8125rem] leading-relaxed'>
        <code>{input}</code>
      </pre>
    </div>
  );
}

function ExampleCard({example, guideLink}: {example: HomeExample; guideLink: ReactNode}) {
  return (
    <article className='bg-card flex flex-col gap-4 rounded-xl border p-4 sm:p-6'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
        <div className='max-w-2xl'>
          <h3 className='text-lg font-semibold tracking-tight'>{example.title}</h3>
          <p className='text-muted-foreground mt-1 text-sm leading-relaxed'>
            {example.description}
          </p>
        </div>
        <a
          href={buildShareUrl(example.input, example.settings)}
          rel='nofollow'
          className={buttonVariants({className: 'shrink-0 self-start'})}
        >
          Open in editor
        </a>
      </div>

      <StaticSankey
        input={example.input}
        settings={example.settings}
        label={example.alt}
        className='rounded-lg border'
      />

      <div className='flex flex-col gap-3'>
        <details className='group bg-muted/40 rounded-lg border'>
          <summary className='flex min-h-10 cursor-pointer list-none items-center gap-1.5 px-3 text-sm font-medium select-none pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden'>
            <ChevronRight className='text-muted-foreground size-4 transition-transform group-open:rotate-90' />
            Show diagram input
          </summary>
          <div className='border-t'>
            <div className='flex justify-end px-3 pt-2'>
              <CopyButton
                value={example.input}
                title='Copy input'
                className={buttonVariants({
                  variant: 'outline',
                  size: 'xs',
                  className: 'cursor-copy hover:no-underline',
                })}
              >
                Copy
              </CopyButton>
            </div>
            <pre className='overflow-x-auto px-3 pt-1 pb-3 font-mono text-[0.8125rem] leading-relaxed'>
              <code>{example.input}</code>
            </pre>
          </div>
        </details>
        <p className='text-muted-foreground text-sm'>{guideLink}</p>
      </div>
    </article>
  );
}

export function HomeContent() {
  const [personalFinance, energyFlows, businessRevenue] = HOME_EXAMPLES;

  return (
    <div className='mx-auto flex w-full max-w-5xl flex-col gap-16 px-4 py-14 sm:py-20'>
      <section className='max-w-3xl'>
        <h1 className='text-3xl font-semibold tracking-tight text-balance sm:text-4xl'>
          Free Sankey Diagram Generator
        </h1>
        <p className='text-muted-foreground mt-4 text-lg leading-relaxed'>
          SankeyDiagram.net turns plain text into{' '}
          <Link
            to='/$'
            params={{_splat: 'how-to/what-is-a-sankey-diagram'}}
            className={inlineLinkClass}
          >
            Sankey diagrams
          </Link>
          : flow charts where the width of each arrow shows how much moves from one place to
          another, like money in a budget, energy in a power grid or visitors on a website. You
          write one line per flow. It is free, needs no sign-up and runs in your browser.
        </p>
      </section>

      <section aria-labelledby='how-to-create' className='flex flex-col gap-6'>
        <div className='max-w-3xl'>
          <h2 id='how-to-create' className='text-xl font-semibold tracking-tight'>
            How to create a Sankey diagram in three steps
          </h2>
          <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>
            Start right in the editor above or read the{' '}
            <Link
              to='/$'
              params={{_splat: 'how-to/create-a-sankey-diagram'}}
              className={inlineLinkClass}
            >
              step-by-step syntax guide
            </Link>{' '}
            for all options.
          </p>
        </div>

        <ol className='grid gap-6 md:grid-cols-3'>
          <li className='bg-card rounded-xl border p-4 sm:p-5'>
            <span className='text-primary text-xs font-semibold tracking-wide uppercase'>
              Step 1
            </span>
            <h3 className='mt-1 font-medium'>Write one flow per line</h3>
            <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>
              Enter <Code>SOURCE [AMOUNT] TARGET</Code> in the Input tab, or import a{' '}
              <Code>.txt</Code> file. Reuse the exact same node name to connect stages, and start
              notes with <Code>//</Code>.
            </p>
          </li>
          <li className='bg-card rounded-xl border p-4 sm:p-5'>
            <span className='text-primary text-xs font-semibold tracking-wide uppercase'>
              Step 2
            </span>
            <h3 className='mt-1 font-medium'>Add automatic totals and colors</h3>
            <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>
              Use <Code>[?]</Code>, <Code>[fill]</Code>, or math in parentheses like{' '}
              <Code>[(3*250)]</Code>. Color a flow with a trailing <Code>[#hex]</Code> or{' '}
              <Link
                to='/$'
                params={{_splat: 'how-to/css-color-names-list-hex-code'}}
                className={inlineLinkClass}
              >
                CSS color name
              </Link>
              , or color a node on its own line.
            </p>
          </li>
          <li className='bg-card rounded-xl border p-4 sm:p-5'>
            <span className='text-primary text-xs font-semibold tracking-wide uppercase'>
              Step 3
            </span>
            <h3 className='mt-1 font-medium'>Style, arrange and export</h3>
            <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>
              Adjust units,{' '}
              <Link
                to='/$'
                params={{_splat: 'how-to/create-a-sankey-diagram'}}
                hash='percentages'
                className={inlineLinkClass}
              >
                percentages
              </Link>
              , palettes and canvas size in Settings, drag nodes on the canvas, then download a PNG,
              SVG, text file or share link in Export.
            </p>
          </li>
        </ol>

        <div className='bg-card flex flex-col gap-4 rounded-xl border p-4 sm:p-6'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
            <div className='max-w-2xl'>
              <h3 className='text-base font-semibold tracking-tight'>{TUTORIAL_EXAMPLE.title}</h3>
              <p className='text-muted-foreground mt-1 text-sm leading-relaxed'>
                {TUTORIAL_EXAMPLE.description}
              </p>
            </div>
            <a
              href={buildShareUrl(TUTORIAL_EXAMPLE.input, TUTORIAL_EXAMPLE.settings)}
              rel='nofollow'
              className={buttonVariants({className: 'shrink-0 self-start'})}
            >
              Open in editor
            </a>
          </div>
          <StaticSankey
            input={TUTORIAL_EXAMPLE.input}
            settings={TUTORIAL_EXAMPLE.settings}
            label={TUTORIAL_EXAMPLE.alt}
            className='rounded-lg border'
          />
          <ExampleInputBlock input={TUTORIAL_EXAMPLE.input} />
        </div>
      </section>

      <section aria-labelledby='examples' className='flex flex-col gap-6'>
        <div className='max-w-3xl'>
          <h2 id='examples' className='text-xl font-semibold tracking-tight'>
            Editable Sankey diagram examples
          </h2>
          <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>
            Open any template directly in the editor to replace the numbers with your own, or browse{' '}
            <Link
              to='/$'
              params={{_splat: 'how-to/example-sankey-diagrams'}}
              className={inlineLinkClass}
            >
              more Sankey diagram examples
            </Link>
            .
          </p>
        </div>

        <div className='flex flex-col gap-8'>
          <ExampleCard
            example={personalFinance}
            guideLink={
              <>
                Building a household budget? Read the{' '}
                <Link
                  to='/$'
                  params={{_splat: 'how-to/sankey-diagram-budget-guide'}}
                  className={inlineLinkClass}
                >
                  personal finance Sankey budget guide
                </Link>
                .
              </>
            }
          />
          <ExampleCard
            example={energyFlows}
            guideLink={
              <>
                New to flow charts? See{' '}
                <Link
                  to='/$'
                  params={{_splat: 'how-to/what-is-a-sankey-diagram'}}
                  className={inlineLinkClass}
                >
                  what a Sankey diagram is and where it is used
                </Link>
                .
              </>
            }
          />
          <ExampleCard
            example={businessRevenue}
            guideLink={
              <>
                Want another finance template? See the{' '}
                <Link
                  to='/$'
                  params={{_splat: 'how-to/example-sankey-diagrams'}}
                  className={inlineLinkClass}
                >
                  example Sankey diagram visualizations
                </Link>{' '}
                page.
              </>
            }
          />
        </div>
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

      <section aria-labelledby='faq' className='max-w-3xl'>
        <h2 id='faq' className='text-xl font-semibold tracking-tight'>
          Frequently asked questions
        </h2>
        <dl className='mt-6 divide-y border-y'>
          <div className='py-5'>
            <dt className='font-medium'>Is SankeyDiagram.net free?</dt>
            <dd className='text-muted-foreground mt-2 text-sm leading-relaxed'>
              Yes. It is free and open source, with no sign-up, paid tiers or ads. You can use the
              diagrams you create in reports, presentations or commercial projects, and turn off the
              watermark in Settings → Canvas.
            </dd>
          </div>
          <div className='py-5'>
            <dt className='font-medium'>Is my diagram data kept private?</dt>
            <dd className='text-muted-foreground mt-2 text-sm leading-relaxed'>
              Everything runs locally in your browser; your diagram text is never uploaded to a
              server. By default, your work is stored only in your browser's local storage, and you
              can disable that at any time with "Save in this browser" in Settings. Share links
              encode the diagram in the URL itself, so only share links you are comfortable making
              readable. See the{' '}
              <Link to='/$' params={{_splat: 'privacypolicy'}} className={inlineLinkClass}>
                privacy policy
              </Link>{' '}
              for details.
            </dd>
          </div>
          <div className='py-5'>
            <dt className='font-medium'>What formats can I export?</dt>
            <dd className='text-muted-foreground mt-2 text-sm leading-relaxed'>
              From the Export tab, you can download a PNG at 1×, 2× or 3× scale (with an optional
              transparent background in Settings), copy a PNG to your clipboard, download a scalable
              SVG vector file, save the plain-text input as a <Code>.txt</Code> file, or copy a
              share link that reopens your diagram, settings and node positions.
            </dd>
          </div>
          <div className='py-5'>
            <dt className='font-medium'>Can I use data from Excel or Google Sheets?</dt>
            <dd className='text-muted-foreground mt-2 text-sm leading-relaxed'>
              Yes, you can paste spreadsheet data using a quick formula. Put source, amount and
              target in columns A, B and C, build each line with{' '}
              <Code>=A2&amp;&quot; [&quot;&amp;B2&amp;&quot;] &quot;&amp;C2</Code>, and copy that
              column into the Input tab. There is no direct <Code>.xlsx</Code> or <Code>.csv</Code>{' '}
              upload (only pasted text or <Code>.txt</Code> files), and formats like{' '}
              <Code>1,500.50</Code>, <Code>1,5</Code> and currency symbols (<Code>$ € £ ₽ ¥</Code>)
              are supported.
            </dd>
          </div>
          <div className='py-5'>
            <dt className='font-medium'>How do automatic calculations work?</dt>
            <dd className='text-muted-foreground mt-2 text-sm leading-relaxed'>
              Use <Code>[?]</Code> to compute what a target node still needs (its outgoing flows
              minus any fixed inflows) and <Code>[fill]</Code> to send whatever remains of a
              source's incoming total after its other outflows. You can also wrap basic arithmetic
              in parentheses such as <Code>[(10000/12)]</Code> using <Code>+ - * /</Code>. Read more
              about{' '}
              <Link
                to='/$'
                params={{_splat: 'how-to/create-a-sankey-diagram'}}
                hash='auto-calculating-flow-amounts'
                className={inlineLinkClass}
              >
                [?] auto-calculation
              </Link>
              ,{' '}
              <Link
                to='/$'
                params={{_splat: 'how-to/create-a-sankey-diagram'}}
                hash='fill-remainder'
                className={inlineLinkClass}
              >
                [fill] remainders
              </Link>{' '}
              and{' '}
              <Link
                to='/$'
                params={{_splat: 'how-to/create-a-sankey-diagram'}}
                hash='math-expressions'
                className={inlineLinkClass}
              >
                math expressions
              </Link>
              .
            </dd>
          </div>
        </dl>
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

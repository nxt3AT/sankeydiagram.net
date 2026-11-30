import {BuyMeACoffeeButton} from '@/components/BuyMeACoffeeButton';
import {Citation} from '@/components/Citation';
import {GuideLinks} from '@/components/GuideLinks';
import {CONTACT_EMAIL, REPOSITORY_URL} from '@/lib/site';

function Section({title, children}: {title: string; children: React.ReactNode}) {
  return (
    <section className='flex flex-col gap-2'>
      <h3 className='text-muted-foreground text-xs font-semibold tracking-wide uppercase'>
        {title}
      </h3>
      {children}
    </section>
  );
}

export function AboutTab() {
  return (
    <div className='flex flex-col gap-5 text-sm leading-relaxed [&_a]:text-link [&_a]:underline-offset-2 [&_a:hover]:underline'>
      <p>
        SankeyDiagram.net turns plain text into Sankey diagrams. It is free and open source, and
        everything runs in your browser: your data never leaves your device unless you share a link.
      </p>

      <Section title='Guides'>
        <GuideLinks className='flex flex-col gap-1.5' />
      </Section>

      <Section title='Links'>
        <ul className='flex flex-col gap-1.5'>
          <li>
            <a href={REPOSITORY_URL} target='_blank' rel='noreferrer'>
              Source code on GitHub
            </a>
          </li>
          <li>
            <a href={`${REPOSITORY_URL}/releases`} target='_blank' rel='noreferrer'>
              Changelog
            </a>
          </li>
          <li>
            <a href={`mailto:${CONTACT_EMAIL}`}>Feedback by email</a>
          </li>
          <li>
            <a href='https://jonasdoesthings.com/' target='_blank' rel='noreferrer'>
              Made by JonasDoesThings
            </a>
          </li>
        </ul>
      </Section>

      <Section title='Using your diagrams'>
        <p>
          Use diagrams made with this tool any way you like. A link back is not required, but it is
          appreciated and helps a lot.
        </p>
        <div className='text-muted-foreground text-xs'>
          <p className='mb-1'>To cite the software:</p>
          <Citation />
        </div>
      </Section>

      <Section title='Support'>
        <p>This is maintained in spare time. If it helped you, you can buy me a coffee.</p>
        <BuyMeACoffeeButton className='w-fit [&_span]:inline' />
      </Section>
    </div>
  );
}

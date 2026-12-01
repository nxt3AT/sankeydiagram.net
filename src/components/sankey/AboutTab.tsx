import {BuyMeACoffeeButton} from '@/components/BuyMeACoffeeButton';
import {Citation} from '@/components/Citation';
import {GuideLinks} from '@/components/GuideLinks';
import {PanelSection} from '@/components/sankey/PanelSection';
import {AUTHOR, CONTACT_EMAIL, REPOSITORY_URL} from '@/lib/site';

export function AboutTab() {
  return (
    <div className='flex flex-col gap-5 text-sm leading-relaxed [&_a:not([data-slot=button])]:text-link [&_a]:underline-offset-2 [&_a:not([data-slot=button]):hover]:underline pointer-coarse:[&_li>a]:block pointer-coarse:[&_li>a]:py-2.5'>
      <p>
        SankeyDiagram.net turns plain text into Sankey diagrams. It is free and open source, and
        everything runs in your browser: your data never leaves your device unless you share a link.
      </p>

      <PanelSection title='Guides'>
        <GuideLinks className='flex flex-col gap-1.5' />
      </PanelSection>

      <PanelSection title='Links'>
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
            <a href={`${REPOSITORY_URL}/issues`} target='_blank' rel='noreferrer'>
              Report a problem
            </a>
          </li>
          <li>
            <a href={`mailto:${CONTACT_EMAIL}`}>Feedback by email</a>
          </li>
          <li>
            <a href={AUTHOR.url} target='_blank' rel='noreferrer'>
              Made by {AUTHOR.name}
            </a>
          </li>
        </ul>
      </PanelSection>

      <PanelSection title='Using your diagrams'>
        <p>
          Use diagrams made with this tool any way you like. A link back is not required, but it is
          appreciated and helps a lot.
        </p>
        <div className='text-muted-foreground text-xs'>
          <p className='mb-1'>To cite the software:</p>
          <Citation />
        </div>
      </PanelSection>

      <PanelSection title='Support'>
        <p>This is maintained in spare time. If it helped you, you can buy me a coffee.</p>
        <BuyMeACoffeeButton className='w-fit [&_span]:inline' />
      </PanelSection>

      <p className='text-muted-foreground text-xs'>Version {__APP_VERSION__}</p>
    </div>
  );
}

import {BuyMeACoffeeButton} from '@/components/BuyMeACoffeeButton.tsx';

export function AboutTab() {
  return (
    <div className='leading-relaxed [&_a]:text-link [&_a]:hover:text-link/75 [&_a]:underline'>
      <h2 className={'font-bold text-lg mt-3'}>What are Sankey Diagrams?</h2>
      <p>
        Sankey diagrams are a type of flow diagram. One of their most fitting uses is for
        visualizing the flow of money in budgets and thus are a valuable tool for personal finance
        budget planning. See <a href={'#TODO'}>"What is a Sankey Diagram"</a> for more information.
      </p>

      <h2 className={'font-bold text-lg mt-3'}>How do I use this tool?</h2>
      <p>
        See <a href={'#TODO'}>"How To create a Sankey Diagram"</a> for more information and a more
        complete guide on how to use this Sankey Diagram maker.
      </p>

      <h2 className={'font-bold text-lg mt-3'}>Examples</h2>
      <ul className={'list-disc list-inside'}>
        <li>
          <a
            href={
              'https://sankeydiagram.net/?content=PTAEGUHkFUCUGECioDaA1AggGWsgFAMYCGAdqAEYCmoRoA5APx0CUAuqACoawDiiHoPCniQskWK2YAoAO5EA5tRQBmAAyr2AFyIAPSgGdZCpQ3YAbAJYA3CyXlTLNu6gDs69gCdKJTQ+u35VAAmd1AAV00LS0iDPydAlQ1QW01KDxJKXzlFVFNkkisDSLspW0L9YoS8/gAxQ1r9VABGAFYk8AAyAAU21SkG5rb2RDCPAHtwTTGdHTbSgqKA3PYKsYIAa0NVjcaUIdAAEg5wLAwjHJQ871SPbVsAW2upa7S7kkefZdB7sfIo6nkREehh+fzMAKBBkGSQIZiI+gAFqAxgAzUCw0gg37/UCA4GofbEEgAEwAnuiPGFEc8fK8iA9rs1QpRCp9IhtMoZsiYVmFyPoCB4LAAHSJjEhbPkCoWiizi3ZNJJAogAL3FoGFQseUn0UsFIrFEqZ7AymhRlh0Or1MsNCqS+mFY0iKNJVv5+tl8q+moMhh9+l2IS0COolAI4rG9wsFXOPNAiLGwuFAR1CMTyecKFaSRRYzGxNT6aWexhZidCJTCaTxcVSQ8pGJkeSqXu+iAA='
            }
            target={'_blank'}
          >
            Simple Budget Example
          </a>
        </li>
      </ul>

      <h2 className={'font-bold text-lg mt-3'}>Attribution</h2>
      <p>
        You may use diagrams generated with this tool in any way. While not required, placing a link
        back to my tool is highly appreciated and helps me a lot!
        <br />
        <br />
        User-Feedback Solution provided by{' '}
        <a href={'https://tinydialog.com/'} target={'_blank'}>
          tinyDialog.com
        </a>
      </p>

      <h2 className={'font-bold text-lg mt-3'}>Support SankeyDiagram.net</h2>
      <p>
        I am maintaining this free open-source tool in my free time. If it helped you, and you feel
        generous, you can{' '}
        <a href={'https://buymeacoffee.com/jonasdoesthings'} target={'_blank'}>
          buy me a coffee (or green tea 🍵)
        </a>
        <BuyMeACoffeeButton className={'mt-2 text-white! no-underline!'} />
      </p>
    </div>
  );
}

import {Link} from '@tanstack/react-router';
import {ChevronRight} from 'lucide-react';

const SYNTAX = [
  ['Salary [3000] Budget', 'A flow from source to target'],
  ['Budget [800] Rent [#e11d48]', 'Flow color: hex or CSS name'],
  ['Budget [#2563eb]', 'Node color, on its own line'],
  ['Budget [?] Food', 'What Food still needs: its outgoing flows minus its fixed inflows'],
  ['Budget [fill] Savings', "What is left of Budget's incoming value"],
  ['Freelance [(3*250)] Budget', 'Math, wrapped in parentheses'],
  ['Salary [3000$] Budget', 'Currency symbol ($ € £ ₽ ¥) before or after the amount is ignored'],
  ['// a note', 'Comment, ignored'],
] as const;

export function SyntaxGuide() {
  return (
    <details className='group bg-muted/40 rounded-lg border'>
      <summary className='flex min-h-10 cursor-pointer list-none items-center gap-1.5 px-3 text-sm font-medium select-none pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden'>
        <ChevronRight className='text-muted-foreground size-4 transition-transform group-open:rotate-90' />
        Syntax cheat sheet
      </summary>
      <dl className='grid gap-x-3 gap-y-2 px-3 pb-3 text-xs'>
        {SYNTAX.map(([code, meaning]) => (
          <div key={code}>
            <dt>
              <code className='bg-background rounded border px-1.5 py-0.5 font-mono'>{code}</code>
            </dt>
            <dd className='text-muted-foreground mt-0.5'>{meaning}</dd>
          </div>
        ))}
      </dl>
      <p className='px-3 pb-3 text-xs'>
        <Link
          to='/$'
          params={{_splat: 'how-to/create-a-sankey-diagram'}}
          className='text-link underline'
        >
          Read the full guide
        </Link>
      </p>
    </details>
  );
}

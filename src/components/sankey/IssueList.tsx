import {CircleAlert} from 'lucide-react';
import type {Issue} from '@/lib/sankey/parser';

interface IssueListProps {
  issues: readonly Issue[];
  input: string;
  onSelect: (line: number) => void;
}

export function IssueList({issues, input, onSelect}: IssueListProps) {
  const lines = input.split('\n');
  return (
    <section
      aria-label='Issues'
      className='border-destructive/30 bg-destructive/5 rounded-lg border'
    >
      <h3 className='text-destructive flex items-center gap-1.5 px-3 pt-2 text-xs font-semibold'>
        <CircleAlert className='size-3.5' />
        {issues.length === 1 ? '1 issue' : `${issues.length} issues`}
      </h3>
      <ul className='max-h-32 overflow-y-auto overscroll-contain p-1'>
        {issues.map((issue, index) => (
          <li key={index}>
            <button
              type='button'
              onClick={() => onSelect(issue.line)}
              className='hover:bg-destructive/10 focus-visible:ring-ring/50 flex min-h-9 w-full items-baseline gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-3 pointer-coarse:min-h-11'
            >
              <span className='text-destructive shrink-0 font-mono text-xs'>L{issue.line}</span>
              <span className='min-w-0'>
                <span className='block'>{issue.message}</span>
                <code className='text-muted-foreground block truncate font-mono text-xs'>
                  {lines[issue.line - 1]?.trim()}
                </code>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

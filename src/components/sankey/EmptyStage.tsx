import {LibraryBig, PenLine} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useSankey} from '@/lib/sankey-context';
import {examples} from '@/lib/sankey/examples';

/** Shown instead of the diagram while the input has no valid flow. */
export function EmptyStage({onEdit}: {onEdit: () => void}) {
  const {input, diagram, replaceInput} = useSankey();
  const [first] = examples;
  const firstIssue = diagram.issues[0];
  const blank = input.trim() === '';

  return (
    <div className='bg-background/60 flex h-full flex-col items-center justify-center gap-3 rounded-lg border px-6 text-center'>
      <h2 className='text-base font-semibold'>
        {blank ? 'Your diagram will appear here' : 'No flows to draw yet'}
      </h2>
      <p className='text-muted-foreground max-w-sm text-sm'>
        {blank && 'Write one flow per line, like '}
        {!blank && firstIssue && `Line ${firstIssue.line}: ${firstIssue.message}. Flows look like `}
        {!blank && !firstIssue && 'The input has only comments so far. Flows look like '}
        <code className='bg-muted rounded px-1.5 py-0.5 font-mono text-xs'>
          Salary [3000] Budget
        </code>
        .
      </p>
      <div className='flex flex-wrap justify-center gap-2'>
        <Button onClick={() => replaceInput(first.input, `Loaded the "${first.title}" example.`)}>
          <LibraryBig />
          Try an example
        </Button>
        {!blank && (
          <Button variant='outline' onClick={onEdit}>
            <PenLine />
            Edit input
          </Button>
        )}
      </div>
    </div>
  );
}

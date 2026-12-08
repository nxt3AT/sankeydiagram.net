import {ChevronDown, LibraryBig} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {examples} from '@/lib/sankey/examples';
import type {Example} from '@/lib/sankey/examples';

export function ExamplePicker({onPick}: {onPick: (example: Example) => void}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant='outline' />}>
        <LibraryBig />
        Examples
        <ChevronDown className='text-muted-foreground' />
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-72'>
        {examples.map((example) => (
          <DropdownMenuItem
            key={example.id}
            className='flex-col items-start gap-0'
            onClick={() => onPick(example)}
          >
            <span className='font-medium'>{example.title}</span>
            <span className='text-muted-foreground text-xs'>{example.description}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

import {useState} from 'react';
import type {DragEvent, Ref} from 'react';
import {FileUp} from 'lucide-react';
import {cn} from '@/lib/utils';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  /** 1-based lines to highlight. */
  markedLines?: readonly number[];
  onFile?: (file: File) => void;
  ref?: Ref<HTMLTextAreaElement>;
  placeholder?: string;
}

const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files');

function countLines(text: string) {
  let count = 1;
  for (let at = text.indexOf('\n'); at !== -1; at = text.indexOf('\n', at + 1)) count++;
  return count;
}

/** A plain textarea with a line-number gutter. Lines never wrap, so numbers always line up. The box fills the room it is given: the rest of the panel beside the stage, on phones the first viewport below the pinned stage. */
export function CodeEditor({
  value,
  onChange,
  markedLines,
  onFile,
  ref,
  placeholder,
}: CodeEditorProps) {
  const [dropping, setDropping] = useState(false);
  const lineCount = countLines(value);
  const rows = value === '' && placeholder ? countLines(placeholder) : lineCount;

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDropping(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile?.(file);
  }

  return (
    <div
      data-editor-scroll
      className={cn(
        'bg-background isolate grid focus-within:border-ring focus-within:ring-ring/30 relative h-[clamp(8rem,calc(100dvh-var(--stage-h)-10rem),50dvh)] overflow-auto rounded-lg border transition-shadow focus-within:ring-3 split:h-auto split:min-h-48 split:flex-1',
        dropping && 'border-primary ring-primary/30 ring-3',
      )}
      onDragOver={(event) => {
        if (!onFile || !hasFiles(event)) return;
        event.preventDefault();
        setDropping(true);
      }}
      onDragLeave={() => setDropping(false)}
      onDrop={handleDrop}
    >
      <div className='relative grid grid-cols-[auto_1fr]'>
        {[...new Set(markedLines)].map((line) => (
          <div
            key={line}
            aria-hidden
            className='border-destructive bg-destructive/10 pointer-events-none absolute inset-x-0 h-6 border-l-2'
            style={{top: `calc(0.5rem + ${line - 1} * 1.5rem)`}}
          />
        ))}
        <div
          aria-hidden
          className='bg-muted/50 text-muted-foreground sticky left-0 z-10 py-2 pr-2 pl-3 text-right font-mono text-xs leading-6 whitespace-pre select-none'
        >
          {Array.from({length: lineCount}, (_, index) => index + 1).join('\n')}
        </div>
        <textarea
          ref={ref}
          aria-label='Diagram data'
          value={value}
          rows={rows}
          wrap='off'
          spellCheck={false}
          autoCapitalize='off'
          autoCorrect='off'
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className='placeholder:text-muted-foreground min-w-0 resize-none overflow-x-auto overflow-y-hidden bg-transparent px-3 py-2 font-mono text-base leading-6 whitespace-pre outline-none split:text-sm'
        />
      </div>
      {dropping && (
        <div className='bg-background/80 text-primary pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-2 text-sm font-medium'>
          <FileUp className='size-4' />
          Drop a .txt file to import it
        </div>
      )}
    </div>
  );
}

/** Selects `line` in the editor and scrolls it to the middle. */
export function jumpToLine(textarea: HTMLTextAreaElement, line: number) {
  const lines = textarea.value.split('\n');
  const start = lines.slice(0, line - 1).reduce((offset, text) => offset + text.length + 1, 0);
  textarea.focus({preventScroll: true});
  textarea.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));

  const scroller = textarea.closest<HTMLElement>('[data-editor-scroll]');
  if (!scroller) return;
  const lineHeight = Number.parseFloat(getComputedStyle(textarea).lineHeight);
  scroller.scrollTo({top: (line - 0.5) * lineHeight - scroller.clientHeight / 2});
}

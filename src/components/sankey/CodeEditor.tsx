import {useState} from 'react';
import type {DragEvent, Ref} from 'react';
import {CircleAlert, FileUp} from 'lucide-react';
import {Popover, PopoverContent, PopoverTrigger} from '@/components/ui/popover';
import type {Issue} from '@/lib/sankey/parser';
import {cn} from '@/lib/utils';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  /** Their lines are highlighted and marked in the gutter, where the messages can be read. */
  issues?: readonly Issue[];
  /** Called with the dropped files. */
  onFiles?: (files: File[]) => void;
  /** Called when plain text is pasted. Return `true` to handle the paste instead of default insertion. */
  onPasteText?: (
    text: string,
    currentValue: string,
    selectionStart: number,
    selectionEnd: number,
  ) => boolean;
  ref?: Ref<HTMLTextAreaElement>;
  placeholder?: string;
}

const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files');

/** Where a 1-based line starts below the top of the editor: its padding plus the lines above. */
const lineTop = (line: number) => `calc(0.5rem + ${line - 1} * 1.5rem)`;

/**
 * Takes the place of a line's number in the gutter: an alert icon and the number, showing what is wrong
 * on hover or click. It is left out of the tab order, the issue list offers the same by keyboard.
 */
function IssueMarker({line, messages}: {line: number; messages: readonly string[]}) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Line ${line}: ${messages.join('; ')}`}
        tabIndex={-1}
        openOnHover
        delay={150}
        className='text-destructive hover:bg-destructive/15 focus-visible:ring-ring/50 absolute inset-x-0 flex h-6 items-center justify-between pr-2 pl-1 font-semibold outline-none focus-visible:ring-3'
        style={{top: lineTop(line)}}
      >
        <CircleAlert aria-hidden className='size-3' />
        {line}
      </PopoverTrigger>
      <PopoverContent align='start' className='w-64 gap-1.5'>
        {messages.map((message, index) => (
          <p key={index} className='flex gap-1.5'>
            <CircleAlert aria-hidden className='text-destructive mt-0.5 size-3.5 shrink-0' />
            {message}
          </p>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function countLines(text: string) {
  let count = 1;
  for (let at = text.indexOf('\n'); at !== -1; at = text.indexOf('\n', at + 1)) count++;
  return count;
}

/** A plain textarea with a line-number gutter. Lines never wrap, so numbers always line up. The box fills the room it is given: the rest of the panel beside the stage, on phones the first viewport below the pinned stage. */
export function CodeEditor({
  value,
  onChange,
  issues = [],
  onFiles,
  onPasteText,
  ref,
  placeholder,
}: CodeEditorProps) {
  const [dropping, setDropping] = useState(false);
  const lineCount = countLines(value);
  const rows = value === '' && placeholder ? countLines(placeholder) : lineCount;
  const messagesByLine = new Map<number, string[]>();
  for (const {line, message} of issues) {
    // Issues arrive debounced, so one may still point below the text after lines were deleted.
    if (line > lineCount) continue;
    messagesByLine.set(line, [...(messagesByLine.get(line) ?? []), message]);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDropping(false);
    onFiles?.([...event.dataTransfer.files]);
  }

  return (
    <div
      data-editor-scroll
      className={cn(
        'bg-background isolate grid focus-within:border-ring focus-within:ring-ring/30 relative h-[clamp(8rem,calc(100dvh-var(--stage-h)-10rem),50dvh)] overflow-auto rounded-lg border transition-shadow focus-within:ring-3 split:h-auto split:min-h-48 split:flex-1',
        dropping && 'border-primary ring-primary/30 ring-3',
      )}
      onDragOver={(event) => {
        if (!onFiles || !hasFiles(event)) return;
        event.preventDefault();
        setDropping(true);
      }}
      onDragLeave={() => setDropping(false)}
      onDrop={handleDrop}
    >
      <div className='relative grid grid-cols-[auto_1fr]'>
        {[...messagesByLine.keys()].map((line) => (
          <div
            key={line}
            aria-hidden
            className='border-destructive bg-destructive/10 pointer-events-none absolute inset-x-0 h-6 border-l-2'
            style={{top: lineTop(line)}}
          />
        ))}
        <div className='bg-muted/50 text-muted-foreground sticky left-0 z-10 py-2 pr-2 pl-5 text-right font-mono text-xs leading-6 select-none'>
          {/* Lines with an issue leave their number to the marker, but keep its width. */}
          <span aria-hidden className='whitespace-pre'>
            {Array.from({length: lineCount}, (_, index) =>
              messagesByLine.has(index + 1) ? ' '.repeat(String(index + 1).length) : index + 1,
            ).join('\n')}
          </span>
          {[...messagesByLine].map(([line, messages]) => (
            <IssueMarker key={line} line={line} messages={messages} />
          ))}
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
          onPaste={(event) => {
            if (!onPasteText) return;
            const pasted = event.clipboardData.getData('text/plain');
            if (!pasted) return;
            const {value: currentValue, selectionStart, selectionEnd} = event.currentTarget;
            if (onPasteText(pasted, currentValue, selectionStart, selectionEnd)) {
              event.preventDefault();
            }
          }}
          className='placeholder:text-muted-foreground/70 min-w-0 placeholder:italic resize-none overflow-x-auto overflow-y-hidden overscroll-x-contain bg-transparent px-3 py-2 font-mono text-base leading-6 whitespace-pre outline-none split:text-sm'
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
  // After a long line the textarea stays scrolled sideways, which would hide the start of this one.
  textarea.scrollLeft = 0;

  const scroller = textarea.closest<HTMLElement>('[data-editor-scroll]');
  if (!scroller) return;
  const lineHeight = Number.parseFloat(getComputedStyle(textarea).lineHeight);
  scroller.scrollTo({left: 0, top: (line - 0.5) * lineHeight - scroller.clientHeight / 2});
}

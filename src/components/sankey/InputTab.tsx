import {useRef} from 'react';
import {Eraser, Upload} from 'lucide-react';
import {CodeEditor, jumpToLine} from '@/components/sankey/CodeEditor';
import {ExamplePicker} from '@/components/sankey/ExamplePicker';
import {IssueList} from '@/components/sankey/IssueList';
import {SyntaxGuide} from '@/components/sankey/SyntaxGuide';
import {Button} from '@/components/ui/button';
import {useSankey} from '@/lib/sankey-context';
import {useDebounced} from '@/lib/use-debounced';

const ISSUE_DELAY_MS = 700;

export function InputTab() {
  const {input, setInput, replaceInput, diagram} = useSankey();
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Wait for a pause in typing, so half-written lines are not flagged while they are written.
  const issues = useDebounced(input.trim() === '' ? [] : diagram.issues, ISSUE_DELAY_MS);
  const flowCount = diagram.flows.length;

  function importFile(file: File | undefined) {
    if (file) void file.text().then((text) => replaceInput(text, `Imported ${file.name}.`));
  }

  return (
    <div className='flex min-h-full flex-col gap-3'>
      <div className='flex items-center gap-1.5'>
        <ExamplePicker
          onPick={(example) =>
            replaceInput(example.input, `Loaded the "${example.title}" example.`)
          }
        />
        <Button variant='outline' onClick={() => fileInputRef.current?.click()}>
          <Upload />
          Import
        </Button>
        <Button
          variant='ghost'
          size='icon'
          aria-label='Clear diagram'
          title='Clear diagram'
          disabled={input === ''}
          onClick={() => replaceInput('', 'Cleared the diagram.')}
        >
          <Eraser />
        </Button>
        <span className='text-muted-foreground ml-auto text-xs tabular-nums'>
          {flowCount === 1 ? '1 flow' : `${flowCount} flows`}
        </span>
        <input
          ref={fileInputRef}
          type='file'
          accept='.txt,text/plain'
          hidden
          onChange={(event) => {
            importFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </div>

      <CodeEditor
        ref={editorRef}
        value={input}
        onChange={setInput}
        markedLines={new Set(issues.map((issue) => issue.line))}
        onFile={(text, name) => replaceInput(text, `Imported ${name}.`)}
        placeholder={'Salary [3000] Budget\nBudget [1200] Rent\nBudget [fill] Savings'}
      />

      {issues.length > 0 && (
        <IssueList
          issues={issues}
          input={input}
          onSelect={(line) => editorRef.current && jumpToLine(editorRef.current, line)}
        />
      )}
      <SyntaxGuide />
    </div>
  );
}

import {useRef, useState} from 'react';
import {Eraser, Upload} from 'lucide-react';
import {CodeEditor, jumpToLine} from '@/components/sankey/CodeEditor';
import {ExamplePicker} from '@/components/sankey/ExamplePicker';
import {IssueList, MAX_LISTED_ISSUES} from '@/components/sankey/IssueList';
import {SyntaxGuide} from '@/components/sankey/SyntaxGuide';
import {Button} from '@/components/ui/button';
import {useSankey} from '@/lib/sankey-context';
import {useDebounced} from '@/lib/use-debounced';

const ISSUE_DELAY_MS = 700;
const MAX_IMPORT_KB = 500;

const isTextFile = (file: File) =>
  file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt');

export function InputTab() {
  const {input, setInput, replaceInput, diagram} = useSankey();
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string>();

  // Wait for a pause in typing, so half-written lines are not flagged while they are written.
  const issues = useDebounced(diagram.issues, ISSUE_DELAY_MS);
  const listedIssues = issues.slice(0, MAX_LISTED_ISSUES);
  const issueLines = listedIssues.map((issue) => issue.line);
  const flowCount = diagram.flows.length;

  function importFile(file: File | undefined) {
    if (!file) return;
    if (!isTextFile(file)) {
      setImportError(`${file.name} is not a text file. Import a .txt file.`);
      return;
    }
    if (file.size > MAX_IMPORT_KB * 1000) {
      const size = Math.round(file.size / 1000).toLocaleString();
      setImportError(`${file.name} is ${size} KB, over the ${MAX_IMPORT_KB} KB limit for imports.`);
      return;
    }
    setImportError(undefined);
    void file.text().then((text) => replaceInput(text, `Imported ${file.name}.`));
  }

  return (
    <div className='flex flex-col gap-3 split:h-full'>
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

      {importError && (
        <p role='alert' className='text-destructive text-xs'>
          {importError}
        </p>
      )}

      <CodeEditor
        ref={editorRef}
        value={input}
        onChange={(next) => {
          setInput(next);
          setImportError(undefined);
        }}
        markedLines={issueLines}
        onFile={importFile}
        placeholder={'Salary [3000] Budget\nBudget [1200] Rent\nBudget [fill] Savings'}
      />

      {issues.length > 0 && (
        <IssueList
          issues={listedIssues}
          total={issues.length}
          input={input}
          onSelect={(line) => editorRef.current && jumpToLine(editorRef.current, line)}
        />
      )}
      <SyntaxGuide />
    </div>
  );
}

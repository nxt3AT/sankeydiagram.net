import {useRef, useState} from 'react';
import {Eraser, Upload} from 'lucide-react';
import {CodeEditor, jumpToLine} from '@/components/sankey/CodeEditor';
import {ExamplePicker} from '@/components/sankey/ExamplePicker';
import {IssueList, MAX_LISTED_ISSUES} from '@/components/sankey/IssueList';
import {PasteSettingsDialog} from '@/components/sankey/PasteSettingsDialog';
import {SyntaxGuide} from '@/components/sankey/SyntaxGuide';
import {Button} from '@/components/ui/button';
import {useSankey} from '@/lib/sankey-context';
import type {SankeySettings} from '@/lib/sankey/settings';
import {MAX_IMPORT_KB} from '@/lib/sankey/share-link';
import {parseDiagramText} from '@/lib/sankey/text-file';
import {useDebounced} from '@/lib/use-debounced';

interface PendingPaste {
  input: string;
  settings: Partial<SankeySettings>;
  selectionStart: number;
  selectionEnd: number;
}

const ISSUE_DELAY_MS = 700;

const isTextFile = (file: File) =>
  file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt');

export function InputTab() {
  const {input, setInput, replaceInput, showNotice, diagram} = useSankey();
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingPaste, setPendingPaste] = useState<PendingPaste>();
  const [pasteDialogOpen, setPasteDialogOpen] = useState(false);

  // Wait for a pause in typing, so half-written lines are not flagged while they are written.
  const issues = useDebounced(diagram.issues, ISSUE_DELAY_MS);
  const listedIssues = issues.slice(0, MAX_LISTED_ISSUES);
  const flowCount = diagram.flows.length;

  /** Imports the first file; a message (shown over the editor, so nothing moves) says what else happened. */
  function importFiles(files: readonly File[]) {
    const [file, ...ignored] = files;
    if (!file) return;
    if (!isTextFile(file)) {
      showNotice(`${file.name} is not a text file. Import a .txt file.`);
      return;
    }
    if (file.size > MAX_IMPORT_KB * 1000) {
      const size = Math.round(file.size / 1000).toLocaleString();
      showNotice(`${file.name} is ${size} KB, over the ${MAX_IMPORT_KB} KB limit for imports.`);
      return;
    }
    const others =
      ignored.length === 0
        ? ''
        : `, ignored ${ignored.length} other file${ignored.length === 1 ? '' : 's'}`;
    file.text().then(
      (text) => {
        const imported = parseDiagramText(text);
        replaceInput(imported.input, `Imported ${file.name}${others}.`, imported.settings);
      },
      () => showNotice(`${file.name} could not be read.`),
    );
  }

  function handlePasteText(text: string, selectionStart: number, selectionEnd: number): boolean {
    const parsed = parseDiagramText(text);
    if (parsed.settings === undefined) return false;
    setPendingPaste({
      input: parsed.input,
      settings: parsed.settings,
      selectionStart,
      selectionEnd,
    });
    setPasteDialogOpen(true);
    return true;
  }

  function finishPaste(applySettings: boolean) {
    if (!pendingPaste) return;
    const nextInput =
      input.slice(0, pendingPaste.selectionStart) +
      pendingPaste.input +
      input.slice(pendingPaste.selectionEnd);
    const {settings} = pendingPaste;
    setPasteDialogOpen(false);
    if (applySettings) {
      replaceInput(nextInput, 'Pasted diagram with settings.', settings);
    } else {
      setInput(nextInput);
    }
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
        <span className='text-muted-foreground ml-auto text-xs whitespace-nowrap tabular-nums max-[22rem]:hidden'>
          {flowCount === 1 ? '1 flow' : `${flowCount} flows`}
        </span>
        <input
          ref={fileInputRef}
          type='file'
          accept='.txt,text/plain'
          hidden
          onChange={(event) => {
            importFiles([...(event.target.files ?? [])]);
            event.target.value = '';
          }}
        />
      </div>

      <CodeEditor
        ref={editorRef}
        value={input}
        onChange={setInput}
        issues={listedIssues}
        onFiles={importFiles}
        onPasteText={handlePasteText}
        placeholder={
          'One flow per line, for example:\nSalary [3000] Budget\nBudget [1200] Rent\nBudget [fill] Savings'
        }
      />

      <PasteSettingsDialog
        open={pasteDialogOpen}
        settings={pendingPaste?.settings}
        onApply={() => finishPaste(true)}
        onPasteWithoutSettings={() => finishPaste(false)}
        onDismiss={() => setPasteDialogOpen(false)}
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

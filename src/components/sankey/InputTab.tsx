import {useRef} from 'react';
import {Upload} from 'lucide-react';
import {Textarea} from '@/components/ui/textarea';
import {Button} from '@/components/ui/button';
import {useSankey} from '@/lib/sankey-context';

export function InputTab() {
  const {input, setInput, diagram} = useSankey();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleFileImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    void file.text().then(setInput);

    // Reset the input so the same file can be re-imported
    event.target.value = '';
  }

  return (
    <div className='flex h-full flex-col gap-3'>
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder='Enter your Sankey diagram data here...'
        className='min-h-0 flex-1 resize-none font-mono text-xs leading-relaxed'
        spellCheck={false}
      />

      {diagram.issues.length > 0 && (
        <ul className='text-destructive max-h-32 shrink-0 space-y-0.5 overflow-y-auto text-xs'>
          {diagram.issues.map((issue, index) => (
            <li key={index}>
              Line {issue.line}: {issue.message}
            </li>
          ))}
        </ul>
      )}

      <input
        ref={fileInputRef}
        type='file'
        accept='.txt'
        onChange={handleFileImport}
        className='hidden'
      />

      <Button variant='outline' size='sm' onClick={() => fileInputRef.current?.click()}>
        <Upload data-icon='inline-start' />
        Import from Text File
      </Button>
    </div>
  );
}

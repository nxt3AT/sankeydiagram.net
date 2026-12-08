import {useState} from 'react';
import {Shuffle} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {Button} from '@/components/ui/button';
import {anonymize} from '@/lib/sankey/anonymize';
import {useSankey} from '@/lib/sankey-context';

/** The "Anonymize" button, which asks before it replaces the diagram. */
export function AnonymizeDialog() {
  const {input, replaceInput} = useSankey();
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant='outline' />}>
        <Shuffle />
        Anonymize
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Anonymize this diagram?</AlertDialogTitle>
          <AlertDialogDescription>
            Node names are replaced with random text and all values are scaled by one random factor.
            A diagram of your own can be brought back right afterwards with &quot;Restore
            previous&quot;.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              replaceInput(anonymize(input), 'Anonymized the diagram.');
              setOpen(false);
            }}
          >
            Anonymize
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

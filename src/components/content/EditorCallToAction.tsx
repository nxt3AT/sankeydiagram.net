import {Link} from '@tanstack/react-router';
import {buttonVariants} from '@/components/ui/button';

const TEXT: Record<string, {heading: string; action: string}> = {
  en: {heading: 'Create your own Sankey Diagram for free', action: 'Open the editor'},
  de: {heading: 'Erstelle dein eigenes Sankey-Diagramm kostenlos', action: 'Zum Generator'},
  es: {heading: 'Crea tu propio diagrama de Sankey gratis', action: 'Abrir el editor'},
};

export function EditorCallToAction({lang}: {lang: string}) {
  const {heading, action} = TEXT[lang] ?? TEXT.en;
  return (
    <aside className='mx-auto mt-14 flex max-w-measure flex-col items-start gap-3 rounded-xl border bg-muted p-6 sm:flex-row sm:items-center sm:justify-between'>
      <p className='text-lg font-semibold'>{heading}</p>
      <Link to='/' className={buttonVariants({size: 'lg'})}>
        {action}
      </Link>
    </aside>
  );
}

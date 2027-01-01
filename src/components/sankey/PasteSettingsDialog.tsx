import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {settingDefinition, settingKeys} from '@/lib/sankey/settings';
import type {SankeySettings, SettingKey} from '@/lib/sankey/settings';

function formatSettingDisplay(key: SettingKey, value: SankeySettings[SettingKey]): string {
  const definition = settingDefinition(key);
  switch (definition.type) {
    case 'boolean':
      return value ? 'On' : 'Off';
    case 'string':
      return value === '' ? '(empty)' : `"${value}"`;
    case 'number':
      return String(value);
    case 'enum': {
      const text = String(value);
      return definition.labels?.[text] ?? text.charAt(0).toUpperCase() + text.slice(1);
    }
  }
}

interface PasteSettingsDialogProps {
  open: boolean;
  settings: Partial<SankeySettings> | undefined;
  onApply: () => void;
  onPasteWithoutSettings: () => void;
  onDismiss: () => void;
}

/** Asks whether to apply settings found in a pasted `// sankey-settings` header. */
export function PasteSettingsDialog({
  open,
  settings,
  onApply,
  onPasteWithoutSettings,
  onDismiss,
}: PasteSettingsDialogProps) {
  const entries = settings
    ? settingKeys.flatMap((key) => {
        const value = settings[key];
        if (value === undefined) return [];
        return [[settingDefinition(key).label, formatSettingDisplay(key, value)] as const];
      })
    : [];

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onDismiss()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apply pasted settings?</AlertDialogTitle>
          <AlertDialogDescription>
            {entries.length > 0
              ? 'The pasted text includes diagram settings. Applying them will also reset unspecified settings to their defaults.'
              : 'The pasted text includes an empty settings header. Applying it will reset all settings to their defaults.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {entries.length > 0 && (
          <dl className='bg-muted/50 grid max-h-48 grid-cols-[1fr_auto] gap-x-4 gap-y-1 overflow-y-auto rounded-lg border px-3 py-2 text-xs'>
            {entries.map(([label, value]) => (
              <div key={label} className='contents'>
                <dt className='text-muted-foreground'>{label}</dt>
                <dd className='text-right font-mono font-medium'>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onPasteWithoutSettings}>
            Paste without settings
          </AlertDialogCancel>
          <AlertDialogAction onClick={onApply}>Apply settings</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

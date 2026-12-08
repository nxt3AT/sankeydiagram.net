import {Info, RotateCcw} from 'lucide-react';
import type {ReactNode} from 'react';
import {SettingControl, settingId} from '@/components/sankey/SettingControl';
import {Popover, PopoverContent, PopoverDescription, PopoverTrigger} from '@/components/ui/popover';
import {settingDefinition} from '@/lib/sankey/settings';
import type {SettingKey} from '@/lib/sankey/settings';
import {useSankey} from '@/lib/sankey-context';
import {cn} from '@/lib/utils';

/** Quiet icon buttons keep their small look, `styles.css` gives them a 44px hit area on touch. */
const QUIET_ICON_BUTTON =
  'text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 relative flex size-5 shrink-0 items-center justify-center rounded-md outline-none after:absolute after:-inset-1 focus-visible:ring-3';

function HelpButton({label, help}: {label: string; help: string}) {
  return (
    <Popover>
      <PopoverTrigger aria-label={`About ${label}`} data-touch-target className={QUIET_ICON_BUTTON}>
        <Info aria-hidden className='size-3.5' />
      </PopoverTrigger>
      <PopoverContent align='start' className='w-64'>
        <PopoverDescription className='text-popover-foreground'>{help}</PopoverDescription>
      </PopoverContent>
    </Popover>
  );
}

/** One line: label, help and (once changed) reset on the left, the control on the right. */
export function SettingRow({
  label,
  help,
  htmlFor,
  changed = false,
  onReset,
  children,
}: {
  label: string;
  help: string;
  htmlFor?: string;
  /** Shows the reset icon. Rows without a default to return to leave both out. */
  changed?: boolean;
  onReset?: () => void;
  children: ReactNode;
}) {
  return (
    <div className='flex min-h-10 items-center gap-2 px-3 py-1'>
      <div className='flex min-w-0 items-center gap-1'>
        <label htmlFor={htmlFor} className='truncate text-sm'>
          {label}
        </label>
        <HelpButton label={label} help={help} />
        {changed && (
          <button
            type='button'
            data-touch-target
            aria-label={`Reset ${label}`}
            title='Reset to default'
            // On touch both icons have a 44px hit area, which must not overlap.
            className={cn(QUIET_ICON_BUTTON, 'pointer-coarse:ml-5')}
            onClick={onReset}
          >
            <RotateCcw aria-hidden className='text-primary size-3.5' />
          </button>
        )}
      </div>
      <div className='flex min-w-0 flex-1 items-center justify-end gap-2'>{children}</div>
    </div>
  );
}

/** The row of a setting, generated from its definition. */
export function GeneratedSettingRow({name}: {name: SettingKey}) {
  const {settings, defaults, setSetting} = useSankey();
  const {label, help} = settingDefinition(name);
  return (
    <SettingRow
      label={label}
      help={help}
      htmlFor={settingId(name)}
      changed={settings[name] !== defaults[name]}
      onReset={() => setSetting(name, defaults[name])}
    >
      <SettingControl name={name} />
    </SettingRow>
  );
}

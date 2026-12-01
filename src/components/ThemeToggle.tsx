import {useEffect, useState} from 'react';
import {Monitor, Moon, Sun} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {applyTheme, readTheme, saveTheme} from '@/lib/theme';
import type {ThemeMode} from '@/lib/theme';

const MODES: {mode: ThemeMode; label: string; icon: LucideIcon}[] = [
  {mode: 'light', label: 'Light', icon: Sun},
  {mode: 'dark', label: 'Dark', icon: Moon},
  {mode: 'auto', label: 'System', icon: Monitor},
];

function isThemeMode(value: unknown): value is ThemeMode {
  return MODES.some(({mode}) => mode === value);
}

export function ThemeToggle() {
  const [mode, setMode] = useState(readTheme);

  useEffect(() => {
    if (mode !== 'auto') return;
    const query = matchMedia('(prefers-color-scheme: dark)');
    const update = () => applyTheme('auto');
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [mode]);

  function choose(next: ThemeMode) {
    setMode(next);
    applyTheme(next);
    saveTheme(next);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='ghost' size='icon' aria-label='Change theme' title='Theme' />}
      >
        {/* The init script sets data-theme before paint, so no icon depends on state read after hydration. */}
        <Monitor className='[html[data-theme]_&]:hidden' />
        <Sun className='hidden [html[data-theme=light]_&]:block' />
        <Moon className='hidden [html[data-theme=dark]_&]:block' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-36'>
        <DropdownMenuRadioGroup
          value={mode}
          onValueChange={(value) => isThemeMode(value) && choose(value)}
        >
          {MODES.map(({mode: value, label, icon: Icon}) => (
            <DropdownMenuRadioItem key={value} value={value} closeOnClick>
              <Icon />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

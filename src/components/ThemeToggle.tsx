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

type ThemeMode = 'light' | 'dark' | 'auto';

const STORAGE_KEY = 'theme';
const MODES: {mode: ThemeMode; label: string; icon: LucideIcon}[] = [
  {mode: 'light', label: 'Light', icon: Sun},
  {mode: 'dark', label: 'Dark', icon: Moon},
  {mode: 'auto', label: 'System', icon: Monitor},
];

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'auto';
}

function readMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isThemeMode(stored) ? stored : 'auto';
  } catch {
    return 'auto';
  }
}

/** Mirrors the no-flash script in `__root.tsx`. */
function applyMode(mode: ThemeMode) {
  const dark =
    mode === 'dark' || (mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(dark ? 'dark' : 'light');
  root.style.colorScheme = dark ? 'dark' : 'light';
  if (mode === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', mode);
}

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>('auto');

  useEffect(() => setMode(readMode()), []);

  useEffect(() => {
    if (mode !== 'auto') return;
    const query = matchMedia('(prefers-color-scheme: dark)');
    const update = () => applyMode('auto');
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [mode]);

  function choose(next: ThemeMode) {
    setMode(next);
    applyMode(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice still applies to this page view.
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='ghost' size='icon' aria-label='Change theme' title='Theme' />}
      >
        <Sun className='dark:hidden' />
        <Moon className='hidden dark:block' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-36'>
        <DropdownMenuRadioGroup
          value={mode}
          onValueChange={(value) => isThemeMode(value) && choose(value)}
        >
          {MODES.map(({mode: value, label, icon: Icon}) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

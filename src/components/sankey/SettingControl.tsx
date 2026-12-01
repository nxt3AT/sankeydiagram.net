import {useState} from 'react';
import {Input} from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {Slider} from '@/components/ui/slider';
import {Switch} from '@/components/ui/switch';
import {ToggleGroup, ToggleGroupItem} from '@/components/ui/toggle-group';
import {isPaletteName, palettes, paletteNames} from '@/lib/sankey/palettes';
import {settingDefinition} from '@/lib/sankey/settings';
import type {SettingKey} from '@/lib/sankey/settings';
import {useSankey} from '@/lib/sankey-context';
import {cn} from '@/lib/utils';

/** The id of a setting's control, which its label points to. */
export const settingId = (name: SettingKey) => `setting-${name}`;

/** Enums with at most this many options show them as a segmented control instead of a select. */
const SEGMENTED_MAX_OPTIONS = 3;

/** Wider ranges, like the canvas size, are too coarse to set with a slider. */
const SLIDER_MAX_RANGE = 100;

function PaletteSwatches({name}: {name: string}) {
  const colors = isPaletteName(name) ? palettes[name] : [];
  return (
    <span aria-hidden className='flex gap-0.5'>
      {colors.slice(0, 6).map((color) => (
        <span key={color} className='size-3 rounded-full' style={{background: color}} />
      ))}
    </span>
  );
}

export function NumberField({
  id,
  'aria-label': ariaLabel,
  value,
  min = -Infinity,
  max = Infinity,
  className,
  onCommit,
}: {
  id?: string;
  'aria-label'?: string;
  value: number;
  min?: number;
  max?: number;
  className?: string;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string>();

  function commit(number: number) {
    if (Number.isFinite(number)) onCommit(Math.min(max, Math.max(min, number)));
    setDraft(undefined);
  }

  /** An empty or invalid draft (which React may not know about) reverts to the current value. */
  function commitTyped(input: HTMLInputElement) {
    if (!Number.isFinite(input.valueAsNumber)) input.value = String(value);
    commit(input.valueAsNumber);
  }

  return (
    <Input
      id={id}
      aria-label={ariaLabel}
      type='number'
      inputMode='numeric'
      min={min}
      max={max}
      value={draft ?? String(value)}
      className={cn('w-16 shrink-0 text-right tabular-nums', className)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={(event) => commitTyped(event.target)}
      onKeyDown={(event) => {
        const direction = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
        if (direction) {
          event.preventDefault();
          const typed = event.currentTarget.valueAsNumber;
          commit((Number.isFinite(typed) ? typed : value) + direction * (event.shiftKey ? 10 : 1));
        } else if (event.key === 'Enter') {
          commitTyped(event.currentTarget);
        }
      }}
    />
  );
}

function SegmentedControl({
  id,
  label,
  value,
  options,
  labels,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: readonly string[];
  labels?: Readonly<Record<string, string>>;
  onChange: (value: string) => void;
}) {
  return (
    <ToggleGroup
      id={id}
      aria-label={label}
      value={[value]}
      spacing={0}
      className='bg-muted min-h-8 shrink-0 gap-0.5 rounded-lg p-0.5'
      // a group of one cannot be switched off, so an emptied selection is ignored
      onValueChange={([next]) => next && onChange(next)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option}
          value={option}
          className='text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground hover:bg-background/60 h-7 rounded-md px-1.5 text-xs max-[22rem]:group-data-[spacing=0]/toggle-group:px-1 aria-pressed:shadow-sm'
        >
          {labels?.[option] ?? option}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function SettingControl({name}: {name: SettingKey}) {
  const {settings, setSetting} = useSankey();
  const definition = settingDefinition(name);
  const value = settings[name];
  const id = settingId(name);

  switch (definition.type) {
    case 'boolean':
      return (
        <Switch
          id={id}
          checked={value === true}
          onCheckedChange={(checked) => setSetting(name, checked)}
        />
      );
    case 'string':
      return (
        <Input
          id={id}
          value={String(value)}
          placeholder={definition.placeholder}
          onChange={(event) => setSetting(name, event.target.value)}
          className='w-28'
        />
      );
    case 'number': {
      const hasSlider =
        definition.min !== undefined &&
        definition.max !== undefined &&
        definition.max - definition.min <= SLIDER_MAX_RANGE;
      return (
        <>
          {hasSlider && (
            <Slider
              aria-label={definition.label}
              className='max-w-28 min-w-12 flex-1'
              value={[Number(value)]}
              min={definition.min}
              max={definition.max}
              onValueChange={(next) => setSetting(name, Array.isArray(next) ? next[0] : next)}
            />
          )}
          <NumberField
            id={id}
            value={Number(value)}
            min={definition.min}
            max={definition.max}
            onCommit={(next) => setSetting(name, next)}
          />
        </>
      );
    }
    case 'enum': {
      if (definition.options.length <= SEGMENTED_MAX_OPTIONS) {
        return (
          <SegmentedControl
            id={id}
            label={definition.label}
            value={String(value)}
            options={definition.options}
            labels={definition.labels}
            onChange={(next) => setSetting(name, next)}
          />
        );
      }
      const isPalette = definition.options === paletteNames;
      const render = (option: string) => (
        <>
          {isPalette && <PaletteSwatches name={option} />}
          <span className='capitalize'>{definition.labels?.[option] ?? option}</span>
        </>
      );
      return (
        <Select value={String(value)} onValueChange={(next) => next && setSetting(name, next)}>
          <SelectTrigger id={id} className='w-44 min-w-0 flex-1 basis-0 max-w-44'>
            <SelectValue className='min-w-0 overflow-hidden'>
              {(option: string) => render(option)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} className='min-w-44'>
            {definition.options.map((option) => (
              <SelectItem key={option} value={option}>
                {render(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }
  }
}

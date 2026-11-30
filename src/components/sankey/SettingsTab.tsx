import {useState} from 'react';
import {RotateCcw, Shuffle} from 'lucide-react';
import {Button} from '@/components/ui/button';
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
import {anonymize} from '@/lib/sankey/anonymize';
import {palettes, paletteNames} from '@/lib/sankey/palettes';
import {
  defaultSettings,
  settingDefinition,
  settingGroups,
  settingKeys,
} from '@/lib/sankey/settings';
import type {SettingKey} from '@/lib/sankey/settings';
import {useSankey} from '@/lib/sankey-context';

const CANVAS_PRESETS = [
  {label: '16:9', width: 1920, height: 1080},
  {label: '4:3', width: 1600, height: 1200},
  {label: '1:1', width: 1200, height: 1200},
  {label: '9:16 story', width: 1080, height: 1920},
] as const;

function PaletteSwatches({name}: {name: string}) {
  const colors = palettes[name as keyof typeof palettes] ?? [];
  return (
    <span aria-hidden className='flex gap-0.5'>
      {colors.slice(0, 6).map((color) => (
        <span key={color} className='size-3 rounded-full' style={{background: color}} />
      ))}
    </span>
  );
}

function NumberField({
  id,
  value,
  min,
  max,
  onCommit,
}: {
  id: string;
  value: number;
  min?: number;
  max?: number;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string>();
  const inRange = (number: number) =>
    Number.isFinite(number) && number >= (min ?? -Infinity) && number <= (max ?? Infinity);

  return (
    <Input
      id={id}
      type='number'
      inputMode='numeric'
      min={min}
      max={max}
      value={draft ?? String(value)}
      className='w-20 text-right tabular-nums pointer-coarse:h-10'
      onChange={(event) => {
        setDraft(event.target.value);
        const number = event.target.valueAsNumber;
        if (inRange(number)) onCommit(number);
      }}
      onBlur={(event) => {
        const number = event.target.valueAsNumber;
        if (Number.isFinite(number)) onCommit(number);
        setDraft(undefined);
      }}
      onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
    />
  );
}

function SettingControl({name}: {name: SettingKey}) {
  const {settings, setSetting} = useSankey();
  const definition = settingDefinition(name);
  const value = settings[name];
  const id = `setting-${name}`;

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
          className='w-28 pointer-coarse:h-10'
        />
      );
    case 'number':
      return (
        <NumberField
          id={id}
          value={Number(value)}
          min={definition.min}
          max={definition.max}
          onCommit={(next) => setSetting(name, next)}
        />
      );
    case 'enum': {
      const isPalette = definition.options === paletteNames;
      const render = (option: string) => (
        <>
          {isPalette && <PaletteSwatches name={option} />}
          <span className='capitalize'>{definition.labels?.[option] ?? option}</span>
        </>
      );
      return (
        <Select value={String(value)} onValueChange={(next) => next && setSetting(name, next)}>
          <SelectTrigger id={id} className={isPalette ? 'w-44' : 'w-32'}>
            <SelectValue>{(option: string) => render(option)}</SelectValue>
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

function SettingRow({name}: {name: SettingKey}) {
  const {settings, setSetting} = useSankey();
  const definition = settingDefinition(name);
  const changed = settings[name] !== defaultSettings[name];
  const showsSlider =
    definition.type === 'number' && definition.min !== undefined && definition.max !== undefined;

  return (
    <div className='border-b py-2 last:border-b-0'>
      <div className='flex min-h-8 items-center gap-2'>
        <label htmlFor={`setting-${name}`} className='min-w-0 flex-1 text-sm font-medium'>
          {definition.label}
        </label>
        {changed && (
          <Button
            variant='ghost'
            size='icon-xs'
            className='text-primary'
            aria-label={`Reset ${definition.label}`}
            title='Reset to default'
            onClick={() => setSetting(name, defaultSettings[name])}
          >
            <RotateCcw />
          </Button>
        )}
        <SettingControl name={name} />
      </div>
      {showsSlider && (
        <Slider
          aria-label={definition.label}
          className='mt-1.5 mb-1 pointer-coarse:py-2'
          value={[Number(settings[name])]}
          min={definition.min}
          max={definition.max}
          onValueChange={(next) => setSetting(name, Array.isArray(next) ? next[0] : next)}
        />
      )}
      <p className='text-muted-foreground mt-0.5 text-xs'>{definition.help}</p>
    </div>
  );
}

function CanvasPresets() {
  const {settings, setSetting} = useSankey();
  const {canvasWidth, canvasHeight} = settings;

  function apply(width: number, height: number) {
    setSetting('canvasWidth', width);
    setSetting('canvasHeight', height);
  }

  const presets = [
    ...CANVAS_PRESETS,
    {label: 'Fit window', width: window.innerWidth, height: window.innerHeight},
  ];
  return (
    <div role='group' aria-label='Canvas size presets' className='flex flex-wrap gap-1.5 pt-2.5'>
      {presets.map(({label, width, height}) => {
        const active = width === canvasWidth && height === canvasHeight;
        return (
          <Button
            key={label}
            size='sm'
            variant={active ? 'secondary' : 'outline'}
            aria-pressed={active}
            className={active ? 'border-primary/50' : undefined}
            onClick={() => apply(width, height)}
          >
            {label}
          </Button>
        );
      })}
    </div>
  );
}

export function SettingsTab() {
  const {settings, input, replaceInput, resetSettings} = useSankey();
  const anyChanged = settingKeys.some((key) => settings[key] !== defaultSettings[key]);

  return (
    <div className='flex flex-col gap-5'>
      <div className='flex items-center justify-between gap-2'>
        <p className='text-muted-foreground text-xs'>Saved in this browser as you change them.</p>
        <Button variant='outline' size='sm' disabled={!anyChanged} onClick={resetSettings}>
          <RotateCcw />
          Reset all
        </Button>
      </div>

      {settingGroups.map((group) => (
        <section key={group.id} aria-labelledby={`settings-${group.id}`}>
          <h3
            id={`settings-${group.id}`}
            className='text-muted-foreground mb-0.5 text-xs font-semibold tracking-wide uppercase'
          >
            {group.label}
          </h3>
          {group.id === 'canvas' && <CanvasPresets />}
          {settingKeys
            .filter((name) => settingDefinition(name).group === group.id)
            .map((name) => (
              <SettingRow key={name} name={name} />
            ))}
        </section>
      ))}

      <section aria-labelledby='settings-tools'>
        <h3
          id='settings-tools'
          className='text-muted-foreground mb-2 text-xs font-semibold tracking-wide uppercase'
        >
          Tools
        </h3>
        <Button
          variant='outline'
          onClick={() => replaceInput(anonymize(input), 'Anonymized the diagram.')}
        >
          <Shuffle />
          Anonymize data
        </Button>
        <p className='text-muted-foreground mt-1.5 text-xs'>
          Randomizes node names and scales all values, e.g. to share a diagram without its data.
        </p>
      </section>
    </div>
  );
}

import {useState} from 'react';
import {RotateCcw, Shuffle} from 'lucide-react';
import {PanelSection} from '@/components/sankey/PanelSection';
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
import {isPaletteName, palettes, paletteNames} from '@/lib/sankey/palettes';
import {settingDefinition, settingGroups, settingKeys} from '@/lib/sankey/settings';
import type {SettingKey} from '@/lib/sankey/settings';
import {useSankey} from '@/lib/sankey-context';

const CANVAS_PRESETS = [
  {label: '16:9', width: 1920, height: 1080},
  {label: '4:3', width: 1600, height: 1200},
  {label: '1:1', width: 1200, height: 1200},
  {label: '9:16 story', width: 1080, height: 1920},
] as const;

/** "Fit stage" makes the canvas this much wider than the stage's artboard area, within these pixel widths. */
const FIT_STAGE = {widthFactor: 1.6, minWidth: 800, maxWidth: 1920};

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

function NumberField({
  id,
  value,
  min = -Infinity,
  max = Infinity,
  onCommit,
}: {
  id: string;
  value: number;
  min?: number;
  max?: number;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string>();

  function commit(number: number) {
    if (Number.isFinite(number)) onCommit(Math.min(max, Math.max(min, number)));
    setDraft(undefined);
  }

  return (
    <Input
      id={id}
      type='number'
      inputMode='numeric'
      min={min}
      max={max}
      value={draft ?? String(value)}
      className='w-20 text-right tabular-nums'
      onChange={(event) => setDraft(event.target.value)}
      onBlur={(event) => commit(event.target.valueAsNumber)}
      onKeyDown={(event) => {
        const direction = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
        if (direction) {
          event.preventDefault();
          const typed = event.currentTarget.valueAsNumber;
          commit((Number.isFinite(typed) ? typed : value) + direction * (event.shiftKey ? 10 : 1));
        } else if (event.key === 'Enter') {
          commit(event.currentTarget.valueAsNumber);
        }
      }}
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
          className='w-28'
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

/** Wider ranges, like the canvas size, are too coarse to set with a slider. */
const SLIDER_MAX_RANGE = 100;

function SettingRow({name}: {name: SettingKey}) {
  const {settings, defaults, setSetting} = useSankey();
  const definition = settingDefinition(name);
  const changed = settings[name] !== defaults[name];
  const showsSlider =
    definition.type === 'number' &&
    definition.min !== undefined &&
    definition.max !== undefined &&
    definition.max - definition.min <= SLIDER_MAX_RANGE;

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
            onClick={() => setSetting(name, defaults[name])}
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
  const {settings, stageBoxRef, setSetting} = useSankey();
  const {canvasWidth, canvasHeight} = settings;

  function apply(width: number, height: number) {
    setSetting('canvasWidth', width);
    setSetting('canvasHeight', height);
  }

  function fitStage() {
    const artboardArea = stageBoxRef.current?.querySelector('[data-artboard-area]');
    if (!artboardArea?.clientWidth) return;
    const width = Math.round(
      Math.min(
        FIT_STAGE.maxWidth,
        Math.max(FIT_STAGE.minWidth, artboardArea.clientWidth * FIT_STAGE.widthFactor),
      ),
    );
    apply(width, Math.round((width * artboardArea.clientHeight) / artboardArea.clientWidth));
  }

  return (
    <div role='group' aria-label='Canvas size presets' className='flex flex-wrap gap-1.5 pt-2.5'>
      {CANVAS_PRESETS.map(({label, width, height}) => {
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
      <Button size='sm' variant='outline' onClick={fitStage}>
        Fit stage
      </Button>
    </div>
  );
}

export function SettingsTab() {
  const {settings, defaults, input, replaceInput, resetSettings} = useSankey();
  const anyChanged = settingKeys.some((key) => settings[key] !== defaults[key]);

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
        <PanelSection key={group.id} title={group.label} className='gap-0.5'>
          {group.id === 'canvas' && <CanvasPresets />}
          {settingKeys
            .filter((name) => settingDefinition(name).group === group.id)
            .map((name) => (
              <SettingRow key={name} name={name} />
            ))}
        </PanelSection>
      ))}

      <PanelSection title='Tools'>
        <Button
          variant='outline'
          onClick={() => replaceInput(anonymize(input), 'Anonymized the diagram.')}
        >
          <Shuffle />
          Anonymize data
        </Button>
        <p className='text-muted-foreground text-xs'>
          Randomizes node names and scales all values, e.g. to share a diagram without its data.
        </p>
      </PanelSection>
    </div>
  );
}

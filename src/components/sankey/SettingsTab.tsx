import {RotateCcw, Shuffle} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Checkbox} from '@/components/ui/checkbox';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {SeparatorWithText} from '@/components/ui/separator';
import {Slider} from '@/components/ui/slider';
import {anonymize} from '@/lib/sankey/anonymize';
import {useSankey} from '@/lib/sankey-context';
import {settingDefinition, settingGroups, settingKeys} from '@/lib/sankey/settings';
import type {SettingKey} from '@/lib/sankey/settings';

function SettingField({name}: {name: SettingKey}) {
  const {settings, setSetting} = useSankey();
  const definition = settingDefinition(name);
  const value = settings[name];
  const id = `setting-${name}`;

  let control;
  switch (definition.type) {
    case 'boolean':
      control = (
        <Checkbox
          id={id}
          checked={value === true}
          onCheckedChange={(checked) => setSetting(name, checked)}
        />
      );
      break;
    case 'string':
      control = (
        <Input
          id={id}
          value={String(value)}
          placeholder={definition.placeholder}
          onChange={(event) => setSetting(name, event.target.value)}
          className='w-24'
        />
      );
      break;
    case 'number':
      control =
        definition.min !== undefined && definition.max !== undefined ? (
          <Slider
            id={id}
            value={[Number(value)]}
            min={definition.min}
            max={definition.max}
            onValueChange={(next) => setSetting(name, Array.isArray(next) ? next[0] : next)}
            className='w-28'
          />
        ) : (
          <Input
            id={id}
            type='number'
            min={definition.min}
            key={String(value)}
            defaultValue={Number(value)}
            onBlur={(event) => {
              setSetting(name, event.target.value);
              event.target.value = String(value);
            }}
            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
            className='w-24'
          />
        );
      break;
    case 'enum':
      control = (
        <Select
          value={String(value)}
          onValueChange={(next) => next !== null && setSetting(name, next)}
        >
          <SelectTrigger id={id} size='sm' className='w-28'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {definition.options.map((option) => (
              <SelectItem key={option} value={option}>
                {definition.labels?.[option] ?? option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
      break;
  }

  const showsValue = definition.type === 'number' && definition.max !== undefined;
  return (
    <div className='flex items-center justify-between gap-3 py-1'>
      <div className='min-w-0'>
        <Label htmlFor={id} className='text-xs'>
          {definition.label}
          {showsValue && ` (${value})`}
        </Label>
        <p className='text-muted-foreground text-xs leading-tight'>{definition.help}</p>
      </div>
      <div className='shrink-0'>{control}</div>
    </div>
  );
}

export function SettingsTab() {
  const {input, setInput, resetSettings} = useSankey();

  return (
    <div className='space-y-1 text-sm'>
      {settingGroups.map((group) => (
        <section key={group.id}>
          <SeparatorWithText className='text-muted-foreground mt-3 mb-1 text-xs font-semibold tracking-wide uppercase first:mt-0'>
            {group.label}
          </SeparatorWithText>
          {settingKeys
            .filter((name) => settingDefinition(name).group === group.id)
            .map((name) => (
              <SettingField key={name} name={name} />
            ))}
        </section>
      ))}

      <SeparatorWithText className='text-muted-foreground mt-3 mb-1 text-xs font-semibold tracking-wide uppercase'>
        Debug
      </SeparatorWithText>
      <div className='flex flex-wrap gap-2'>
        <Button variant='outline' size='sm' onClick={resetSettings}>
          <RotateCcw data-icon='inline-start' />
          Reset Settings
        </Button>
        <Button variant='outline' size='sm' onClick={() => setInput(anonymize(input))}>
          <Shuffle data-icon='inline-start' />
          Anonymize Data
        </Button>
      </div>
    </div>
  );
}

import {useCallback} from 'react';
import {Shuffle} from 'lucide-react';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Checkbox} from '@/components/ui/checkbox';
import {Slider} from '@/components/ui/slider';
import {Button} from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {useSankey} from '@/lib/sankey-context';
import {VALID_COLOR_PALETTES} from '@/lib/colors';
import type {ColorPalette, NodeTextPlacement} from '@/lib/sankey-types';
import {SeparatorWithText} from '@/components/ui/separator.tsx';

// ---------------------------------------------------------------------------
// Section heading
// ---------------------------------------------------------------------------

function SectionHeading({children}: {children: React.ReactNode}) {
  return (
    <SeparatorWithText
      className={
        'text-muted-foreground text-xs mt-3 mb-1 font-semibold tracking-wide uppercase first:mt-0'
      }
    >
      {children}
    </SeparatorWithText>
  );
}

// ---------------------------------------------------------------------------
// Reusable setting row
// ---------------------------------------------------------------------------

function SettingRow({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className='flex items-center justify-between gap-3 py-1'>
      <Label htmlFor={htmlFor} className='min-w-0 shrink text-xs'>
        {label}
      </Label>
      <div className='flex shrink-0 items-center gap-2'>{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Anonymize helper
// ---------------------------------------------------------------------------

function generateRandomName(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  const length = 4 + Math.floor(Math.random() * 5);
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result.charAt(0).toUpperCase() + result.slice(1);
}

function anonymizeInput(input: string): string {
  const nameMap = new Map<string, string>();
  const factor = 0.5 + Math.random() * 2;

  function getAnonymizedName(name: string): string {
    const existing = nameMap.get(name);
    if (existing) return existing;
    const newName = generateRandomName();
    nameMap.set(name, newName);
    return newName;
  }

  return input
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('//')) return line;

      // Match the sankey syntax: SOURCE [VALUE] TARGET [COLOR]?
      const match = trimmed.match(/^(.+?)\[([^\]]+)]\s*(.+?)(\s*\[([^\]]+)])?\s*$/);
      if (!match) return line;

      const source = match[1].trim();
      const value = match[2].trim();
      const target = match[3].trim();
      const color = match[5] ? match[5].trim() : undefined;

      const anonSource = getAnonymizedName(source);
      const anonTarget = getAnonymizedName(target);

      // Anonymize the value if it's numeric
      let anonValue = value;
      if (value !== '?') {
        const num = parseFloat(value.replace(/[,$€£₽¥]/g, ''));
        if (!isNaN(num)) {
          anonValue = String(Math.round(num * factor * 100) / 100);
        }
      }

      const colorPart = color ? ` [${color}]` : '';
      return `${anonSource} [${anonValue}] ${anonTarget}${colorPart}`;
    })
    .join('\n');
}

// ---------------------------------------------------------------------------
// Settings tab
// ---------------------------------------------------------------------------

export function SettingsTab() {
  const {settings, updateSetting, input, setInput} = useSankey();

  const handleAnonymize = useCallback(() => {
    setInput(anonymizeInput(input));
  }, [input, setInput]);

  return (
    <div className='space-y-1 text-sm'>
      {/* Data */}
      <SectionHeading>Data</SectionHeading>

      <SettingRow label='Precision' htmlFor='setting-precision'>
        <Input
          id='setting-precision'
          type='number'
          min={0}
          max={15}
          value={settings.precision}
          onChange={(e) => updateSetting('precision', parseInt(e.target.value) || 0)}
          className='w-16'
        />
      </SettingRow>

      <SettingRow label='Hide trailing zeros'>
        <Checkbox
          checked={settings.hideZeros}
          onCheckedChange={(checked) => updateSetting('hideZeros', checked === true)}
        />
      </SettingRow>

      <SettingRow label='Thousands separators'>
        <Checkbox
          checked={settings.separators}
          onCheckedChange={(checked) => updateSetting('separators', checked === true)}
        />
      </SettingRow>

      <SettingRow label='Prefix' htmlFor='setting-prefix'>
        <Input
          id='setting-prefix'
          value={settings.prefix}
          onChange={(e) => updateSetting('prefix', e.target.value)}
          placeholder='e.g. "€"'
          className='w-20'
        />
      </SettingRow>

      <SettingRow label='Suffix' htmlFor='setting-suffix'>
        <Input
          id='setting-suffix'
          value={settings.suffix}
          onChange={(e) => updateSetting('suffix', e.target.value)}
          placeholder='e.g. "%"'
          className='w-20'
        />
      </SettingRow>

      <SettingRow label='Hide numbers'>
        <Checkbox
          checked={settings.hideNumbers}
          onCheckedChange={(checked) => updateSetting('hideNumbers', checked === true)}
        />
      </SettingRow>

      {/* Flows */}
      <SectionHeading>Flows</SectionHeading>

      <SettingRow label='Color scheme'>
        <Select
          value={settings.colorScheme}
          onValueChange={(val) => updateSetting('colorScheme', val as ColorPalette)}
        >
          <SelectTrigger size='sm' className='w-24'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.keys(VALID_COLOR_PALETTES).map((palette) => (
              <SelectItem key={palette} value={palette}>
                {palette}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingRow>

      <SettingRow label={`Flow opacity (${settings.flowOpacity}%)`}>
        <Slider
          value={[settings.flowOpacity]}
          onValueChange={(val) =>
            updateSetting('flowOpacity', Array.isArray(val) ? (val[0] ?? 50) : val)
          }
          min={0}
          max={100}
          className='w-24'
        />
      </SettingRow>

      <SettingRow label='Color by first word'>
        <Checkbox
          checked={settings.flowColorBasedOnFirstWord}
          onCheckedChange={(checked) =>
            updateSetting('flowColorBasedOnFirstWord', checked === true)
          }
        />
      </SettingRow>

      {/* Nodes */}
      <SectionHeading>Nodes</SectionHeading>

      <SettingRow label='Use colors'>
        <Checkbox
          checked={settings.nodeUseColors}
          onCheckedChange={(checked) => updateSetting('nodeUseColors', checked === true)}
        />
      </SettingRow>

      <SettingRow label='Node width' htmlFor='setting-node-width'>
        <Input
          id='setting-node-width'
          type='number'
          min={0}
          value={settings.nodeWidth}
          onChange={(e) => updateSetting('nodeWidth', parseInt(e.target.value) || 0)}
          className='w-16'
        />
      </SettingRow>

      <SettingRow label={`Label BG opacity (${settings.nodeTextBackgroundOpacity}%)`}>
        <Slider
          value={[settings.nodeTextBackgroundOpacity]}
          onValueChange={(val) =>
            updateSetting('nodeTextBackgroundOpacity', Array.isArray(val) ? (val[0] ?? 0) : val)
          }
          min={0}
          max={100}
          className='w-24'
        />
      </SettingRow>

      <SettingRow label='Label placement'>
        <Select
          value={settings.nodeTextPlacement}
          onValueChange={(val) => updateSetting('nodeTextPlacement', val as NodeTextPlacement)}
        >
          <SelectTrigger size='sm' className='w-24'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='inside'>Inside</SelectItem>
            <SelectItem value='outside'>Outside</SelectItem>
            <SelectItem value='above'>Above</SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>

      <SettingRow label='Sort by line number'>
        <Checkbox
          checked={settings.sortNodesByLineNumber}
          onCheckedChange={(checked) => updateSetting('sortNodesByLineNumber', checked === true)}
        />
      </SettingRow>

      {/* Advanced */}
      <SectionHeading>Advanced</SectionHeading>

      <SettingRow label='Canvas width' htmlFor='setting-canvas-width'>
        <Input
          id='setting-canvas-width'
          type='number'
          min={0}
          value={settings.canvasWidth}
          onChange={(e) => updateSetting('canvasWidth', parseInt(e.target.value) || 0)}
          className='w-20'
        />
      </SettingRow>

      <SettingRow label='Canvas height' htmlFor='setting-canvas-height'>
        <Input
          id='setting-canvas-height'
          type='number'
          min={0}
          value={settings.canvasHeight}
          onChange={(e) => updateSetting('canvasHeight', parseInt(e.target.value) || 0)}
          className='w-20'
        />
      </SettingRow>

      <SettingRow label='Font size' htmlFor='setting-font-size'>
        <Input
          id='setting-font-size'
          type='number'
          min={0}
          value={settings.fontSize}
          onChange={(e) => updateSetting('fontSize', parseInt(e.target.value) || 0)}
          className='w-16'
        />
      </SettingRow>

      <SettingRow label='Hide watermark'>
        <Checkbox
          checked={settings.disableWatermark}
          onCheckedChange={(checked) => updateSetting('disableWatermark', checked === true)}
        />
      </SettingRow>

      {/* Debug */}
      <SectionHeading>Debug</SectionHeading>

      <Button variant='outline' size='sm' onClick={handleAnonymize}>
        <Shuffle data-icon='inline-start' />
        Anonymize Data
      </Button>
    </div>
  );
}

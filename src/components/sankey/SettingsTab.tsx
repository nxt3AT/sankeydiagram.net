import {Frame, Hash, Network, RotateCcw, Waypoints, Wrench} from 'lucide-react';
import type {ReactNode} from 'react';
import {AnonymizeDialog} from '@/components/sankey/AnonymizeDialog';
import {PanelSection} from '@/components/sankey/PanelSection';
import {NumberField} from '@/components/sankey/SettingControl';
import {GeneratedSettingRow, SettingRow} from '@/components/sankey/SettingRow';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {
  settingDefinition,
  settingDefinitions,
  settingGroups,
  settingKeys,
} from '@/lib/sankey/settings';
import type {SettingKey} from '@/lib/sankey/settings';
import {useSankey} from '@/lib/sankey-context';

const CANVAS_PRESETS = [
  {label: '16:9', width: 1920, height: 1080},
  {label: '4:3', width: 1600, height: 1200},
  {label: '1:1', width: 1200, height: 1200},
  {label: '9:16', width: 1080, height: 1920},
] as const;

/** "Fit stage" makes the canvas this much wider than the stage's artboard area, within these pixel widths. */
const FIT_STAGE = {widthFactor: 1.6, minWidth: 800, maxWidth: 1920};

const GROUP_ICONS = {
  data: Hash,
  flows: Waypoints,
  nodes: Network,
  canvas: Frame,
};

function Card({children}: {children: ReactNode}) {
  return <div className='bg-card divide-y rounded-xl border'>{children}</div>;
}

/** Prefix and suffix share one row. */
function AffixRow() {
  const {settings, defaults, setSetting} = useSankey();

  return (
    <SettingRow
      label='Prefix / suffix'
      help='Text before and after every value, e.g. a currency symbol or a unit.'
      htmlFor='setting-prefix'
      changed={settings.prefix !== defaults.prefix || settings.suffix !== defaults.suffix}
      onReset={() => {
        setSetting('prefix', defaults.prefix);
        setSetting('suffix', defaults.suffix);
      }}
    >
      <Input
        id='setting-prefix'
        aria-label={settingDefinitions.prefix.label}
        className='w-16'
        value={settings.prefix}
        placeholder={settingDefinitions.prefix.placeholder}
        onChange={(event) => setSetting('prefix', event.target.value)}
      />
      <Input
        aria-label={settingDefinitions.suffix.label}
        className='w-16'
        value={settings.suffix}
        placeholder={settingDefinitions.suffix.placeholder}
        onChange={(event) => setSetting('suffix', event.target.value)}
      />
    </SettingRow>
  );
}

/** Width and height share one row, with the presets below it. */
function SizeRow() {
  const {settings, defaults, stageBoxRef, setSetting} = useSankey();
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
    <div>
      <SettingRow
        label='Size'
        help='Diagram width × height in pixels. Fit stage matches the shape of the visible stage.'
        htmlFor='setting-canvasWidth'
        changed={canvasWidth !== defaults.canvasWidth || canvasHeight !== defaults.canvasHeight}
        onReset={() => apply(defaults.canvasWidth, defaults.canvasHeight)}
      >
        <NumberField
          id='setting-canvasWidth'
          className='w-[4.5rem] px-2'
          aria-label={settingDefinitions.canvasWidth.label}
          value={canvasWidth}
          min={settingDefinitions.canvasWidth.min}
          max={settingDefinitions.canvasWidth.max}
          onCommit={(next) => setSetting('canvasWidth', next)}
        />
        <span aria-hidden className='text-muted-foreground text-sm'>
          ×
        </span>
        <NumberField
          className='w-[4.5rem] px-2'
          aria-label={settingDefinitions.canvasHeight.label}
          value={canvasHeight}
          min={settingDefinitions.canvasHeight.min}
          max={settingDefinitions.canvasHeight.max}
          onCommit={(next) => setSetting('canvasHeight', next)}
        />
      </SettingRow>
      <div
        role='group'
        aria-label='Canvas size presets'
        className='flex flex-wrap gap-1.5 px-3 pb-2.5'
      >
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
    </div>
  );
}

/** Rows that replace the generated rows of several settings, keyed by the first of them. */
const COMBINED_ROWS: Partial<Record<SettingKey, () => ReactNode>> = {
  prefix: AffixRow,
  canvasWidth: SizeRow,
};
const COMBINED_AWAY = new Set<SettingKey>(['suffix', 'canvasHeight']);

function ToolRow({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className='flex items-center gap-3 px-3 py-2.5'>
      <div className='min-w-0 flex-1'>
        <p className='text-sm'>{title}</p>
        <p className='text-muted-foreground text-xs'>{description}</p>
      </div>
      {children}
    </div>
  );
}

export function SettingsTab() {
  const {settings, defaults, resetSettings} = useSankey();
  const anyChanged = settingKeys.some((key) => settings[key] !== defaults[key]);

  return (
    <div className='flex flex-col gap-6'>
      {settingGroups.map((group) => (
        <PanelSection key={group.id} title={group.label} icon={GROUP_ICONS[group.id]}>
          <Card>
            {settingKeys
              .filter((name) => settingDefinition(name).group === group.id)
              .map((name) => {
                const Combined = COMBINED_ROWS[name];
                if (Combined) return <Combined key={name} />;
                return COMBINED_AWAY.has(name) ? null : (
                  <GeneratedSettingRow key={name} name={name} />
                );
              })}
          </Card>
        </PanelSection>
      ))}

      <PanelSection title='Tools' icon={Wrench}>
        <Card>
          <ToolRow
            title='Anonymize data'
            description='Randomizes names and scales values, to share a diagram safely.'
          >
            <AnonymizeDialog />
          </ToolRow>
          <ToolRow
            title='Reset all settings'
            description='Back to the defaults. Settings are saved in this browser.'
          >
            <Button variant='outline' disabled={!anyChanged} onClick={resetSettings}>
              <RotateCcw />
              Reset
            </Button>
          </ToolRow>
        </Card>
      </PanelSection>
    </div>
  );
}

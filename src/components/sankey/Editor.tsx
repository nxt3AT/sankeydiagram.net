import {useState} from 'react';
import {
  Download,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  SlidersHorizontal,
} from 'lucide-react';
import {AboutTab} from '@/components/sankey/AboutTab';
import {BackupNotice} from '@/components/sankey/BackupNotice';
import {EditorLayout} from '@/components/sankey/EditorLayout';
import {EmptyStage} from '@/components/sankey/EmptyStage';
import {ExportTab} from '@/components/sankey/ExportTab';
import {InputTab} from '@/components/sankey/InputTab';
import {SankeyDiagram} from '@/components/sankey/SankeyDiagram';
import {SettingsTab} from '@/components/sankey/SettingsTab';
import {Button} from '@/components/ui/button';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {SankeyProvider, useSankey} from '@/lib/sankey-context';

const TABS = [
  {value: 'input', label: 'Input', icon: PenLine, content: <InputTab />},
  {value: 'settings', label: 'Settings', icon: SlidersHorizontal, content: <SettingsTab />},
  {value: 'export', label: 'Export', icon: Download, content: <ExportTab />},
  {value: 'about', label: 'About', icon: Info, content: <AboutTab />},
];

function EditorContent() {
  const {diagram} = useSankey();
  const [tab, setTab] = useState('input');
  const [panelOpen, setPanelOpen] = useState(true);

  return (
    <EditorLayout
      panelOpen={panelOpen}
      panel={
        <Tabs value={tab} onValueChange={setTab} className='flex-1'>
          <div className='flex items-stretch border-b'>
            <TabsList className='flex-1 border-b-0'>
              {TABS.map(({value, label, icon: Icon}) => (
                <TabsTrigger key={value} value={value}>
                  <Icon />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            <Button
              variant='ghost'
              size='icon'
              className='mx-1 hidden self-center split:inline-flex'
              aria-label='Hide panel'
              title='Hide panel'
              onClick={() => setPanelOpen(false)}
            >
              <PanelLeftClose />
            </Button>
          </div>
          <BackupNotice />
          {TABS.map(({value, content}) => (
            <TabsContent
              key={value}
              value={value}
              className='overflow-y-auto overscroll-contain p-3 split:p-4'
            >
              {content}
            </TabsContent>
          ))}
        </Tabs>
      }
      stage={
        <>
          {diagram.flows.length > 0 ? (
            <SankeyDiagram />
          ) : (
            <EmptyStage onEdit={() => setTab('input')} />
          )}
          {!panelOpen && (
            <Button
              variant='outline'
              size='icon'
              className='absolute top-4 left-4 hidden split:inline-flex'
              aria-label='Show panel'
              title='Show panel'
              onClick={() => setPanelOpen(true)}
            >
              <PanelLeftOpen />
            </Button>
          )}
        </>
      }
    />
  );
}

export function Editor() {
  return (
    <SankeyProvider>
      <EditorContent />
    </SankeyProvider>
  );
}

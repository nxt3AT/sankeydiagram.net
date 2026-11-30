import {ClientOnly, createFileRoute} from '@tanstack/react-router';
import {Card, CardContent, CardHeader} from '@/components/ui/card';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {SankeyProvider} from '@/lib/sankey-context';
import {InputTab} from '@/components/sankey/InputTab';
import {SettingsTab} from '@/components/sankey/SettingsTab';
import {ExportTab} from '@/components/sankey/ExportTab';
import {AboutTab} from '@/components/sankey/AboutTab';
import {SankeyDiagram} from '@/components/sankey/SankeyDiagram';
import {SITE_DESCRIPTION} from '@/lib/site';
import {pageHead} from '@/seo';

export const Route = createFileRoute('/')({
  head: () =>
    pageHead({
      title: 'SankeyDiagram Tool: Generate Sankey Diagrams with ease',
      description: SITE_DESCRIPTION,
      path: '/',
      jsonLd: 'WebApplication',
    }),
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <ClientOnly>
      <SankeyProvider>
        <main className='flex h-screen flex-col gap-4 p-4 lg:flex-row'>
          {/* Left panel: Tabs */}
          <Card className='flex min-h-0 w-full shrink-0 flex-col lg:w-1/4'>
            <Tabs defaultValue='input' className='flex min-h-0 flex-1 flex-col'>
              <CardHeader className='shrink-0'>
                <TabsList className='w-full'>
                  <TabsTrigger value='input'>Input</TabsTrigger>
                  <TabsTrigger value='settings'>Settings</TabsTrigger>
                  <TabsTrigger value='exports'>Exports</TabsTrigger>
                  <TabsTrigger value='about'>About</TabsTrigger>
                </TabsList>
              </CardHeader>

              <CardContent className='min-h-0 flex-1 overflow-y-auto'>
                <TabsContent value='input' className='h-full'>
                  <InputTab />
                </TabsContent>
                <TabsContent value='settings'>
                  <SettingsTab />
                </TabsContent>
                <TabsContent value='exports'>
                  <ExportTab />
                </TabsContent>
                <TabsContent value='about'>
                  <AboutTab />
                </TabsContent>
              </CardContent>
            </Tabs>
          </Card>

          {/* Right panel: Preview */}
          <Card className='flex min-h-0 w-full flex-1 flex-col'>
            <CardContent className='min-h-0 flex-1'>
              <SankeyDiagram />
            </CardContent>
          </Card>
        </main>
      </SankeyProvider>
    </ClientOnly>
  );
}

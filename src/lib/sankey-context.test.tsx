import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {act} from 'react';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {SankeyProvider, useSankey} from '@/lib/sankey-context';
import {
  defaultEditorState,
  isSavingEnabled,
  loadSession,
  saveEditorState,
  setSavingEnabled,
} from '@/lib/sankey/editor-state';
import {examples} from '@/lib/sankey/examples';
import {buildShareUrl} from '@/lib/sankey/share-link';

Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});

type Editor = ReturnType<typeof useSankey>;

let root: Root;
let editor: Editor;

function Probe() {
  editor = useSankey();
  return null;
}

async function mount() {
  root = createRoot(document.createElement('div'));
  await act(async () =>
    root.render(
      <SankeyProvider>
        <Probe />
      </SankeyProvider>,
    ),
  );
}

const mine = {...defaultEditorState, input: 'Mine [10] Work'};

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

afterEach(async () => {
  await act(async () => root.unmount());
  localStorage.clear();
});

describe('backup persistence', () => {
  it('saves the diagram a share link replaces, before the link overwrites the saved one', async () => {
    saveEditorState(mine);
    window.history.replaceState(null, '', buildShareUrl('shared [2] diagram'));
    await mount();
    expect(editor.backup?.state.input).toBe('Mine [10] Work');

    await act(async () => root.unmount());
    window.history.replaceState(null, '', '/');
    expect(loadSession().backup?.state.input).toBe('Mine [10] Work');
  });

  it('forgets a backup created in the session once it is dismissed or the input is edited', async () => {
    saveEditorState(mine);
    await mount();

    await act(async () => editor.replaceInput('', 'Cleared the diagram.'));
    expect(loadSession().backup?.message).toBe('Cleared the diagram.');
    await act(async () => editor.dismissBackup());
    expect(loadSession().backup).toBeUndefined();

    await act(async () => editor.setInput('x [1] y'));
    await act(async () => editor.replaceInput('other [1] diagram', 'Imported.'));
    expect(loadSession().backup).toBeDefined();
    await act(async () => editor.setInput('typed'));
    expect(loadSession().backup).toBeUndefined();
  });

  it('forgets a backup that was restored', async () => {
    saveEditorState(mine);
    await mount();
    await act(async () => editor.replaceInput('', 'Cleared the diagram.'));
    await act(async () => editor.restoreBackup());
    expect(editor.input).toBe('Mine [10] Work');
    expect(loadSession().backup).toBeUndefined();
  });

  it('applies imported settings, resets unspecified ones, and restores previous settings from backup', async () => {
    saveEditorState({
      ...mine,
      settings: {...defaultEditorState.settings, canvasTheme: 'dark', fontSize: 28},
    });
    await mount();

    await act(async () =>
      editor.replaceInput('other [1] diagram', 'Imported diagram.txt.', {
        canvasWidth: 1600,
        suffix: ' USD',
      }),
    );
    expect(editor.input).toBe('other [1] diagram');
    expect(editor.settings).toEqual({
      ...defaultEditorState.settings,
      canvasWidth: 1600,
      suffix: ' USD',
    });

    await act(async () => editor.restoreBackup());
    expect(editor.input).toBe('Mine [10] Work');
    expect(editor.settings.canvasTheme).toBe('dark');
    expect(editor.settings.fontSize).toBe(28);
    expect(editor.settings.canvasWidth).toBe(defaultEditorState.settings.canvasWidth);
  });

  it('applies imported settings even when the diagram text is unchanged, keeping node positions', async () => {
    saveEditorState({...mine, nodePositions: {Mine: {x: 12, y: 34}}});
    await mount();

    await act(async () => editor.replaceInput(mine.input, 'Imported diagram.txt.', {fontSize: 26}));
    expect(editor.settings.fontSize).toBe(26);
    expect(editor.nodePositions).toEqual({Mine: {x: 12, y: 34}});
    expect(editor.backup?.state.settings.fontSize).toBe(defaultEditorState.settings.fontSize);
  });

  it('keeps existing settings when replacing input without imported settings', async () => {
    saveEditorState({
      ...mine,
      settings: {...defaultEditorState.settings, canvasTheme: 'dark'},
    });
    await mount();

    await act(async () => editor.replaceInput('plain [2] file', 'Imported plain.txt.'));
    expect(editor.input).toBe('plain [2] file');
    expect(editor.settings.canvasTheme).toBe('dark');
  });

  it('backs up customized settings on a built-in example when an import overwrites them, but not on content-only swaps', async () => {
    saveEditorState({
      ...defaultEditorState,
      settings: {...defaultEditorState.settings, canvasTheme: 'dark', fontSize: 28},
    });
    await mount();

    await act(async () => editor.replaceInput(examples[0].input, 'Loaded example.'));
    expect(editor.backup).toBeUndefined();

    await act(async () =>
      editor.replaceInput('imported [1] flow', 'Imported diagram.txt.', {canvasWidth: 1600}),
    );
    expect(editor.backup?.state.settings.canvasTheme).toBe('dark');
    expect(editor.backup?.state.settings.fontSize).toBe(28);

    await act(async () => editor.restoreBackup());
    expect(editor.settings.canvasTheme).toBe('dark');
    expect(editor.settings.fontSize).toBe(28);
  });
});

describe('two tabs', () => {
  it('does not overwrite newer work of another tab with the stale parts of this one', async () => {
    saveEditorState(mine);
    await mount();
    // Another tab replaces the input while this one still shows the old text.
    saveEditorState({...mine, input: 'Newer [5] Work'});
    await act(async () => editor.setSetting('precision', 4));
    await act(async () => window.dispatchEvent(new Event('pagehide')));
    expect(loadSession().state.input).toBe('Newer [5] Work');
    expect(loadSession().state.settings.precision).toBe(4);
  });

  it('saves a share link as a whole', async () => {
    saveEditorState(mine);
    window.history.replaceState(null, '', buildShareUrl('shared [2] diagram'));
    await mount();
    await act(async () => window.dispatchEvent(new Event('pagehide')));
    expect(loadSession().state.input).toBe('shared [2] diagram');
  });
});

describe('backup and examples', () => {
  it('keeps the backup of real work through several examples', async () => {
    saveEditorState(mine);
    await mount();
    await act(async () => editor.replaceInput(examples[0].input, 'Loaded A.'));
    await act(async () => editor.replaceInput(examples[1].input, 'Loaded B.'));
    expect(editor.backup?.state.input).toBe('Mine [10] Work');
    expect(editor.backup?.message).toBe('Loaded B.');
    await act(async () => editor.restoreBackup());
    expect(editor.input).toBe('Mine [10] Work');
  });

  it('offers no backup when an untouched example replaces another', async () => {
    saveEditorState({...defaultEditorState, input: examples[0].input});
    await mount();
    await act(async () => editor.replaceInput(examples[1].input, 'Loaded B.'));
    expect(editor.backup).toBeUndefined();
  });
});

describe('notice', () => {
  it('reports an unreadable share link until dismissed or the input changes', async () => {
    window.history.replaceState(null, '', '/?content=garbage');
    await mount();
    expect(editor.notice).toMatch(/could not be read/);
    await act(async () => editor.setInput('x [1] y'));
    expect(editor.notice).toBeUndefined();
  });
});

/** Another tab flips the saving switch. */
const flip = (enabled: boolean) =>
  act(async () => {
    setSavingEnabled(enabled);
    window.dispatchEvent(new StorageEvent('storage'));
  });

describe('saving preference', () => {
  it('keeps the diagram in memory while saving is off and saves it as a whole when turned on', async () => {
    saveEditorState(mine);
    await mount();
    await act(async () => editor.setSavingEnabled(false));
    expect(localStorage.getItem('sankeydiagram.net:editor:v1')).toBeNull();

    await act(async () => editor.setInput('typed [3] later'));
    await act(async () => window.dispatchEvent(new Event('pagehide')));
    expect(localStorage.getItem('sankeydiagram.net:editor:v1')).toBeNull();
    expect(editor.input).toBe('typed [3] later');

    await act(async () => editor.setSavingEnabled(true));
    expect(loadSession().state.input).toBe('typed [3] later');
  });

  it('follows the switch of another tab and then saves what was typed in the meantime', async () => {
    await mount();
    await flip(false);
    expect(editor.savingEnabled).toBe(false);
    await act(async () => editor.setInput('typed [3] while off'));
    await act(async () => window.dispatchEvent(new Event('pagehide')));

    await flip(true);
    saveEditorState(mine);
    expect(editor.savingEnabled).toBe(true);
    await act(async () => editor.setSetting('precision', 3));
    await act(async () => window.dispatchEvent(new Event('pagehide')));
    expect(loadSession().state).toMatchObject({
      input: 'typed [3] while off',
      settings: {precision: 3},
    });
  });

  it('keeps a share link in the address bar while saving is off and drops it once saving is on', async () => {
    setSavingEnabled(false);
    const link = buildShareUrl('shared [2] diagram');
    window.history.replaceState(null, '', link);
    await mount();
    expect(window.location.pathname + window.location.search).toBe(link);

    await act(async () => editor.setSavingEnabled(true));
    expect(window.location.search).toBe('');
    expect(loadSession().state.input).toBe('shared [2] diagram');
  });

  it('stays off after a reload', async () => {
    await mount();
    await act(async () => editor.setSavingEnabled(false));
    await act(async () => root.unmount());
    await mount();
    expect(editor.savingEnabled).toBe(false);
    expect(isSavingEnabled()).toBe(false);
  });
});

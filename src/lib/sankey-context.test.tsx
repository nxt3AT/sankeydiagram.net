import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {act} from 'react';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {SankeyProvider, useSankey} from '@/lib/sankey-context';
import {defaultEditorState, loadSession, saveEditorState} from '@/lib/sankey/editor-state';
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
});

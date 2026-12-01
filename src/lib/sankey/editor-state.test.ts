import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {
  defaultEditorState,
  defaultInput,
  deviceDefaults,
  loadSession,
  saveBackup,
  saveEditorState,
} from '@/lib/sankey/editor-state';
import {examples} from '@/lib/sankey/examples';
import {buildShareUrl} from '@/lib/sankey/share-link';
import {defaultSettings} from '@/lib/sankey/settings';

const STORAGE_KEY = 'sankeydiagram.net:editor:v1';

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  localStorage.clear();
});

describe('loadSession', () => {
  it('starts with the defaults', () => {
    expect(loadSession().state).toEqual(defaultEditorState);
    expect(defaultEditorState.input).toBe(defaultInput);
  });

  it('restores what was saved, storing only non-default settings', () => {
    const state = {
      input: 'a [1] b',
      settings: {...defaultSettings, precision: 3, prefix: '€'},
      nodePositions: {a: {x: 1, y: 2}},
    };
    saveEditorState(state);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).settings).toEqual({
      precision: 3,
      prefix: '€',
    });
    expect(loadSession().state).toEqual(state);
  });

  it('keeps an input the user emptied', () => {
    saveEditorState({...defaultEditorState, input: ''});
    expect(loadSession().state.input).toBe('');
  });

  it('tolerates corrupt, foreign and partly invalid storage', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadSession().state).toEqual(defaultEditorState);

    localStorage.setItem(STORAGE_KEY, '[1,2]');
    expect(loadSession().state).toEqual(defaultEditorState);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        input: 42,
        settings: {precision: 'abc', fontSize: 30, colorScheme: 'nope', bogus: true},
        nodePositions: {a: {x: 1, y: 2}, b: {x: 'no'}, c: null},
      }),
    );
    expect(loadSession().state).toEqual({
      input: defaultInput,
      settings: {...defaultSettings, fontSize: 30},
      nodePositions: {a: {x: 1, y: 2}},
    });
  });

  it('prefers a share link over stored state', () => {
    saveEditorState({...defaultEditorState, input: 'stored [1] state'});
    window.history.replaceState(
      null,
      '',
      buildShareUrl('shared [2] diagram', {valueMode: 'percent'}, {shared: {x: 5, y: 6}}),
    );
    expect(loadSession().state).toEqual({
      input: 'shared [2] diagram',
      settings: {...defaultSettings, valueMode: 'percent'},
      nodePositions: {shared: {x: 5, y: 6}},
    });
  });

  it('ignores a query string that is no share link', () => {
    saveEditorState({...defaultEditorState, input: 'stored [1] state'});
    window.history.replaceState(null, '', '/?utm_source=x');
    expect(loadSession().state.input).toBe('stored [1] state');
    expect(loadSession().fromShareLink).toBe(false);
  });

  it('says whether the state came from a share link', () => {
    window.history.replaceState(null, '', buildShareUrl('shared [2] diagram'));
    expect(loadSession().fromShareLink).toBe(true);
  });

  describe('on a small screen', () => {
    const matchMedia = window.matchMedia;
    beforeEach(() => {
      window.matchMedia = ((query: string) => ({matches: true, media: query})) as never;
    });
    afterEach(() => {
      window.matchMedia = matchMedia;
    });

    it('starts a first visit with a canvas that fits the stage', () => {
      expect(loadSession().state.settings).toMatchObject({canvasWidth: 960, canvasHeight: 400});
      expect(deviceDefaults()).toMatchObject({canvasWidth: 960, canvasHeight: 400});
    });

    it('starts a first visit on a medium screen with a canvas that is legible', () => {
      window.matchMedia = ((query: string) => ({
        matches: query.includes('79.99rem') && !query.includes('39.99rem'),
        media: query,
      })) as never;
      expect(loadSession().state.settings).toMatchObject({canvasWidth: 1280, canvasHeight: 720});
      expect(deviceDefaults()).toMatchObject({canvasWidth: 1280, canvasHeight: 720});
    });

    it('keeps the canvas a returning visitor chose, even the desktop default', () => {
      saveEditorState({...defaultEditorState, settings: defaultSettings});
      expect(loadSession().state.settings).toEqual(defaultSettings);
    });
  });
});

describe('unreadable share links', () => {
  it('opens with the stored state and says so', () => {
    saveEditorState({...defaultEditorState, input: 'stored [1] state'});
    window.history.replaceState(null, '', '/?content=garbage');
    const session = loadSession();
    expect(session.state.input).toBe('stored [1] state');
    expect(session.fromShareLink).toBe(false);
    expect(session.unreadableLink).toBe(true);
  });

  it('is not flagged without a content parameter', () => {
    expect(loadSession().unreadableLink).toBe(false);
  });
});

describe('saveEditorState', () => {
  it('only replaces the parts that changed since the last save', () => {
    const base = {...defaultEditorState, input: 'old [1] text'};
    saveEditorState(base);
    // Another tab saved a new input and positions in the meantime.
    saveEditorState({...base, input: 'new [2] text', nodePositions: {a: {x: 1, y: 2}}});
    saveEditorState({...base, settings: {...base.settings, precision: 4}}, base);
    expect(loadSession().state).toEqual({
      input: 'new [2] text',
      settings: {...defaultSettings, precision: 4},
      nodePositions: {a: {x: 1, y: 2}},
    });
  });

  it('does not throw when storage is unavailable', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error('quota');
    };
    try {
      expect(() => saveEditorState(defaultEditorState)).not.toThrow();
    } finally {
      Storage.prototype.setItem = original;
    }
  });
});

const open = (input: string) =>
  window.history.replaceState(null, '', buildShareUrl(input, {valueMode: 'percent'}));

describe('loadSession backup', () => {
  const work = {...defaultEditorState, input: 'mine [1] work', nodePositions: {mine: {x: 1, y: 2}}};

  it('keeps the saved diagram a share link replaces', () => {
    saveEditorState(work);
    open('shared [2] diagram');
    expect(loadSession().backup).toEqual({message: 'Opened a shared diagram.', state: work});
  });

  it('has nothing to back up when the saved diagram was untouched or empty', () => {
    open('shared [2] diagram');
    expect(loadSession().backup).toBeUndefined();
    saveEditorState({...defaultEditorState, input: '  '});
    expect(loadSession().backup).toBeUndefined();
  });

  it('has nothing to back up when the link is the saved diagram', () => {
    saveEditorState({...work, input: 'same [1] diagram'});
    open('same [1] diagram');
    expect(loadSession().backup).toBeUndefined();
  });

  it('restores a backup from an earlier session until it is cleared', () => {
    saveBackup({message: 'Loaded an example.', state: work});
    expect(loadSession().backup).toEqual({message: 'Loaded an example.', state: work});
    saveBackup(undefined);
    expect(loadSession().backup).toBeUndefined();
  });

  it('ignores a backup without a diagram', () => {
    localStorage.setItem('sankeydiagram.net:backup:v1', '{"message":"x","state":{}}');
    expect(loadSession().backup).toBeUndefined();
  });

  it('has nothing to back up when the saved diagram is a built-in example', () => {
    saveEditorState({...defaultEditorState, input: examples[0].input});
    open('shared [2] diagram');
    expect(loadSession().backup).toBeUndefined();
  });

  it('ignores a corrupt backup', () => {
    localStorage.setItem('sankeydiagram.net:backup:v1', '{"message":1}');
    expect(loadSession().backup).toBeUndefined();
  });
});

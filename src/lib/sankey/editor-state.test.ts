import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {
  defaultEditorState,
  defaultInput,
  deviceDefaults,
  clearEditorStorage,
  isSavingEnabled,
  loadSession,
  saveBackup,
  saveEditorState,
  setSavingEnabled,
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

  it('prefers a share link over stored state and says it came from one', () => {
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
    expect(loadSession().fromShareLink).toBe(true);
  });

  it('ignores a query string that is no share link', () => {
    saveEditorState({...defaultEditorState, input: 'stored [1] state'});
    window.history.replaceState(null, '', '/?utm_source=x');
    expect(loadSession().state.input).toBe('stored [1] state');
    expect(loadSession().fromShareLink).toBe(false);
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
      expect(loadSession().state.settings).toMatchObject({canvasWidth: 720, canvasHeight: 540});
      expect(deviceDefaults()).toMatchObject({canvasWidth: 720, canvasHeight: 540});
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
  it('is not flagged without a content parameter, otherwise opens with the stored state and says so', () => {
    expect(loadSession().unreadableLink).toBe(false);
    saveEditorState({...defaultEditorState, input: 'stored [1] state'});
    window.history.replaceState(null, '', '/?content=garbage');
    const session = loadSession();
    expect(session.state.input).toBe('stored [1] state');
    expect(session.fromShareLink).toBe(false);
    expect(session.unreadableLink).toBe(true);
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

  it.each([
    ['the saved diagram was never touched', undefined, 'shared [2] diagram'],
    ['the saved diagram is empty', {...defaultEditorState, input: '  '}, 'shared [2] diagram'],
    ['the link is the saved diagram', {...work, input: 'same [1] diagram'}, 'same [1] diagram'],
    [
      'the saved diagram is a built-in example',
      {...defaultEditorState, input: examples[0].input},
      'shared [2] diagram',
    ],
  ])('offers no backup when %s', (_, saved, link) => {
    if (saved) saveEditorState(saved);
    open(link);
    expect(loadSession().backup).toBeUndefined();
  });

  it('describes an earlier backup by the link when the link replaces an untouched example', () => {
    saveBackup({message: 'Loaded the "Energy flow" example.', state: work});
    saveEditorState({...defaultEditorState, input: examples[0].input});
    open('shared [2] diagram');
    expect(loadSession().backup).toEqual({message: 'Opened a shared diagram.', state: work});
  });

  it('restores a backup from an earlier session until it is cleared', () => {
    saveBackup({message: 'Loaded an example.', state: work});
    expect(loadSession().backup).toEqual({message: 'Loaded an example.', state: work});
    saveBackup(undefined);
    expect(loadSession().backup).toBeUndefined();
  });

  it.each([
    ['without a diagram', '{"message":"x","state":{}}'],
    ['with a message that is no text', '{"message":1}'],
  ])('ignores a malformed backup %s', (_, stored) => {
    localStorage.setItem('sankeydiagram.net:backup:v1', stored);
    expect(loadSession().backup).toBeUndefined();
  });
});

describe('saving preference', () => {
  const state = {...defaultEditorState, input: 'a [1] b'};

  it('deletes what is stored when turned off and writes nothing afterwards', () => {
    saveEditorState(state);
    saveBackup({message: 'Cleared.', state});
    setSavingEnabled(false);
    expect(isSavingEnabled()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem('sankeydiagram.net:backup:v1')).toBeNull();

    saveEditorState(state);
    saveBackup({message: 'Cleared.', state});
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem('sankeydiagram.net:backup:v1')).toBeNull();
    expect(loadSession().state.input).toBe(defaultInput);
  });

  it('survives clearEditorStorage and saves again once turned on', () => {
    setSavingEnabled(false);
    clearEditorStorage();
    expect(isSavingEnabled()).toBe(false);
    setSavingEnabled(true);
    saveEditorState(state);
    expect(loadSession().state.input).toBe('a [1] b');
  });
});

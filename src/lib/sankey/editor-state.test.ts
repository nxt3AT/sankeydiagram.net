import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {
  defaultEditorState,
  defaultInput,
  initialBackup,
  initialEditorState,
  saveBackup,
  saveEditorState,
} from '@/lib/sankey/editor-state';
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

describe('initialEditorState', () => {
  it('starts with the defaults', () => {
    expect(initialEditorState()).toEqual(defaultEditorState);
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
    expect(initialEditorState()).toEqual(state);
  });

  it('keeps an input the user emptied', () => {
    saveEditorState({...defaultEditorState, input: ''});
    expect(initialEditorState().input).toBe('');
  });

  it('tolerates corrupt, foreign and partly invalid storage', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(initialEditorState()).toEqual(defaultEditorState);

    localStorage.setItem(STORAGE_KEY, '[1,2]');
    expect(initialEditorState()).toEqual(defaultEditorState);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        input: 42,
        settings: {precision: 'abc', fontSize: 30, colorScheme: 'nope', bogus: true},
        nodePositions: {a: {x: 1, y: 2}, b: {x: 'no'}, c: null},
      }),
    );
    expect(initialEditorState()).toEqual({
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
    expect(initialEditorState()).toEqual({
      input: 'shared [2] diagram',
      settings: {...defaultSettings, valueMode: 'percent'},
      nodePositions: {shared: {x: 5, y: 6}},
    });
  });

  it('ignores a query string that is no share link', () => {
    saveEditorState({...defaultEditorState, input: 'stored [1] state'});
    window.history.replaceState(null, '', '/?utm_source=x');
    expect(initialEditorState().input).toBe('stored [1] state');
  });
});

describe('saveEditorState', () => {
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

describe('initialBackup', () => {
  const work = {...defaultEditorState, input: 'mine [1] work', nodePositions: {mine: {x: 1, y: 2}}};

  it('keeps the saved diagram a share link replaces', () => {
    saveEditorState(work);
    open('shared [2] diagram');
    expect(initialBackup()).toEqual({message: 'Opened a shared diagram.', state: work});
  });

  it('has nothing to back up when the saved diagram was untouched or empty', () => {
    open('shared [2] diagram');
    expect(initialBackup()).toBeUndefined();
    saveEditorState({...defaultEditorState, input: '  '});
    expect(initialBackup()).toBeUndefined();
  });

  it('has nothing to back up when the link is the saved diagram', () => {
    saveEditorState({...work, input: 'same [1] diagram'});
    open('same [1] diagram');
    expect(initialBackup()).toBeUndefined();
  });

  it('restores a backup from an earlier session until it is cleared', () => {
    saveBackup({message: 'Loaded an example.', state: work});
    expect(initialBackup()).toEqual({message: 'Loaded an example.', state: work});
    saveBackup(undefined);
    expect(initialBackup()).toBeUndefined();
  });

  it('ignores a corrupt backup', () => {
    localStorage.setItem('sankeydiagram.net:backup:v1', '{"message":1}');
    expect(initialBackup()).toBeUndefined();
  });
});

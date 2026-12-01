import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {THEME_INIT_SCRIPT, applyTheme, readTheme, saveTheme} from '@/lib/theme';

const matchMedia = window.matchMedia;
const root = document.documentElement;

function systemPrefers(scheme: 'dark' | 'light') {
  window.matchMedia = ((query: string) => ({
    matches: scheme === 'dark' && query.includes('dark'),
  })) as never;
}

beforeEach(() => {
  localStorage.clear();
  root.removeAttribute('class');
  root.removeAttribute('data-theme');
  systemPrefers('light');
});

afterEach(() => {
  window.matchMedia = matchMedia;
});

describe('applyTheme', () => {
  it('sets the class, color scheme and data-theme of an explicit mode', () => {
    applyTheme('dark');
    expect(root.className).toBe('dark');
    expect(root.style.colorScheme).toBe('dark');
    expect(root.dataset.theme).toBe('dark');
  });

  it('follows the system in auto mode and leaves data-theme off', () => {
    systemPrefers('dark');
    applyTheme('auto');
    expect(root.className).toBe('dark');
    expect(root.dataset.theme).toBeUndefined();
  });

  it('replaces the previous mode', () => {
    applyTheme('dark');
    applyTheme('light');
    expect(root.className).toBe('light');
    expect(root.dataset.theme).toBe('light');
  });
});

describe('saved theme', () => {
  it('round-trips and falls back to auto for anything unknown', () => {
    expect(readTheme()).toBe('auto');
    saveTheme('dark');
    expect(readTheme()).toBe('dark');
    localStorage.setItem('theme', 'purple');
    expect(readTheme()).toBe('auto');
  });
});

describe('THEME_INIT_SCRIPT', () => {
  it('applies the saved theme on its own', () => {
    saveTheme('dark');
    new Function(THEME_INIT_SCRIPT)();
    expect(root.className).toBe('dark');
    expect(root.dataset.theme).toBe('dark');
  });
});

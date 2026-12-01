import {describe, expect, it} from 'vitest';
import {parseSubsets, subsetsFor} from '@/lib/sankey/export-font';

const css = `
@font-face {
  font-family: 'Geist Variable';
  src: url(./files/geist-cyrillic-wght-normal.woff2) format('woff2-variations');
  unicode-range: U+0301,U+0400-045F,U+2116;
}
@font-face {
  font-family: 'Geist Variable';
  src: url(./files/geist-latin-ext-wght-normal.woff2) format('woff2-variations');
  unicode-range: U+0100-02BA,U+20A0-20AB;
}
@font-face {
  font-family: 'Geist Variable';
  src: url(./files/geist-latin-wght-normal.woff2) format('woff2-variations');
  unicode-range: U+0000-00FF,U+20AC;
}`;
const subsets = parseSubsets(css);
const files = (text: string) => subsetsFor(text, subsets).map(({file}) => file);

describe('parseSubsets', () => {
  it('reads the file and the covered characters of every subset', () => {
    expect(subsets.map(({file}) => file)).toEqual([
      'geist-cyrillic-wght-normal.woff2',
      'geist-latin-ext-wght-normal.woff2',
      'geist-latin-wght-normal.woff2',
    ]);
    expect(subsets[0].codePoints).toEqual([
      [0x301, 0x301],
      [0x400, 0x45f],
      [0x2116, 0x2116],
    ]);
  });
});

describe('subsetsFor', () => {
  it('needs only latin for plain labels', () => {
    expect(files('Revenue 1,200.5 € net')).toEqual(['geist-latin-wght-normal.woff2']);
  });

  it('adds the subsets of the scripts that are used', () => {
    expect(files('Łódź')).toEqual([
      'geist-latin-ext-wght-normal.woff2',
      'geist-latin-wght-normal.woff2',
    ]);
    expect(files('Бюджет 100')).toEqual([
      'geist-cyrillic-wght-normal.woff2',
      'geist-latin-wght-normal.woff2',
    ]);
  });

  it('copes with characters beyond the basic plane and with empty text', () => {
    expect(files('💰')).toEqual([]);
    expect(files('')).toEqual([]);
  });
});

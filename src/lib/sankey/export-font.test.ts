import {afterEach, describe, expect, it, vi} from 'vitest';
import {parseSubsets, subsetsFor} from '@/lib/sankey/font-subsets';
import {embedSubsets} from '@/lib/sankey/export-font';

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

  it('matches characters beyond the basic plane by code point, and needs nothing for empty text', () => {
    const emoji = parseSubsets(`@font-face {
  font-family: 'Geist Variable';
  src: url(./files/geist-emoji-wght-normal.woff2) format('woff2-variations');
  unicode-range: U+1F300-1F5FF;
}`);
    expect(subsetsFor('💰 100', emoji).map(({file}) => file)).toEqual([
      'geist-emoji-wght-normal.woff2',
    ]);
    expect(files('💰')).toEqual([]);
    expect(files('')).toEqual([]);
  });
});

describe('embedSubsets', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('embeds the subsets that loaded and skips the ones that did not', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.includes('cyrillic')
          ? new Response('<html>not found</html>', {status: 404})
          : new Response(new Blob(['font'])),
      ),
    );
    const faces = await embedSubsets(subsetsFor('Бюджет 100', subsets));
    expect(faces.match(/@font-face/g)).toHaveLength(1);
    expect(faces).toContain('data:');
    expect(faces).not.toContain('not found');
  });
});

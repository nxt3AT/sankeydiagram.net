import {describe, expect, it} from 'vitest';
import {compressToBase64} from 'lz-string';
import {MAX_IMPORT_KB, buildShareUrl, readShareUrl} from '@/lib/sankey/share-link';
import {parseDiagram} from '@/lib/sankey/parser';
import {v1ShareLinks} from '@/lib/sankey/v1-links.fixture';

const read = (search: string) => readShareUrl(search)!;
const readUrl = (url: string) => read(url.slice(1));

describe('buildShareUrl', () => {
  it('returns a root-relative url and works without a window', () => {
    expect(buildShareUrl('a [1] b')).toMatch(/^\/\?content=[^&]+$/);
  });

  it('percent-encodes the content so + / = survive any query parser', () => {
    const url = buildShareUrl('a [10] b\nb [5] c [red]\n');
    expect(url.slice(2)).not.toMatch(/[+/]/);
    expect(new URLSearchParams(url.slice(2)).get('content')).toBe(
      compressToBase64('a [10] b\nb [5] c [red]\n'),
    );
  });

  it('includes only non-default settings, enums by name', () => {
    const url = buildShareUrl('a [1] b', {
      precision: 1,
      hideZeros: false,
      colorScheme: 'paired',
      suffix: ' $',
    });
    const params = new URLSearchParams(url.slice(2));
    expect(params.get('sankey-settings-hidezeros')).toBe('false');
    expect(params.get('sankey-settings-colorscheme')).toBe('paired');
    expect(params.get('sankey-settings-suffix')).toBe(' $');
    expect(params.has('sankey-settings-precision')).toBe(false);
    expect(url).not.toContain('+');
  });

  it('adds no positions parameter without manual positions', () => {
    expect(buildShareUrl('a [1] b', {}, {})).not.toContain('positions');
  });
});

describe('round trip', () => {
  it('restores input, settings and node positions', () => {
    const input = '// ünïcode ✓ + / = &\nSalary [1,500] Budget [#ff0000]\nBudget [fill] Rent & Co';
    const settings = {
      valueMode: 'both',
      prefix: '€ ',
      separators: true,
      nodeWidth: 3,
      canvasHeight: 800,
    } as const;
    const positions = {Salary: {x: 10.4, y: 20.6}, 'Rent & Co': {x: -5, y: 1000}};
    const result = readUrl(buildShareUrl(input, settings, positions));
    expect(result.input).toBe(input);
    expect(result.settings).toEqual(settings);
    expect(result.nodePositions).toEqual({Salary: {x: 10, y: 21}, 'Rent & Co': {x: -5, y: 1000}});
  });

  it('works for empty content, long content and through URLSearchParams', () => {
    expect(readUrl(buildShareUrl('')).input).toBe('');
    const long = Array.from({length: 500}, (_, i) => `node ${i} [${i}] node ${i + 1}`).join('\n');
    expect(readUrl(buildShareUrl(long)).input).toBe(long);
    const viaParams = `?${new URLSearchParams(buildShareUrl('a [1] b', {suffix: ' x'}).slice(2))}`;
    expect(read(viaParams)).toMatchObject({input: 'a [1] b', settings: {suffix: ' x'}});
  });

  it('accepts a leading question mark or none', () => {
    const query = buildShareUrl('a [1] b').slice(1);
    expect(read(query).input).toBe('a [1] b');
    expect(read(query.slice(1)).input).toBe('a [1] b');
  });
});

describe('reading v1 links', () => {
  it('opens every v1 link', () => {
    for (const link of v1ShareLinks) {
      const result = readShareUrl(link);
      expect(result, link.slice(0, 40)).toBeDefined();
      const diagram = parseDiagram(result!.input);
      expect(diagram.flows.length).toBeGreaterThan(0);
      expect(diagram.issues).toEqual([]);
    }
  });

  it('reads settings of a v1 link, converting indexes and values', () => {
    const link = v1ShareLinks.find(
      (candidate) =>
        candidate.includes('settings-colorscheme=4') && candidate.includes('separators'),
    )!;
    expect(read(link).settings).toEqual({
      separators: true,
      suffix: '$',
      colorScheme: 'set3',
      flowOpacity: 45,
      sortNodesByLineNumber: true,
      canvasWidth: 2300,
      canvasHeight: 1150,
    });
  });

  it('decodes the small report example', () => {
    const link =
      '?content=IYAg2gjADAuiBGAoe4CscDG4BOBTAJjIkA==&sankey-settings-hidezeros=false&sankey-settings-node-width=3&sankey-settings-colorscheme=2';
    expect(read(link)).toEqual({
      input: 'a [10] b\nb [5] c [red]\n',
      settings: {hideZeros: false, nodeWidth: 3, colorScheme: 'paired'},
      nodePositions: {},
    });
  });

  it('keeps raw + / = of unencoded base64 (no plus-to-space conversion)', () => {
    const input = Array.from({length: 40}, (_, i) => `~~ ${i}? [${i * 7}] ::${i * 13}`).join('\n');
    const raw = compressToBase64(input);
    expect(raw).toMatch(/[+/]/);
    expect(read(`?content=${raw}&`).input).toBe(input);
  });

  it('survives + that was turned into a space', () => {
    const raw = compressToBase64('x'.repeat(18) + '\nä [1] ö');
    expect(raw).toContain('+');
    expect(read(`?content=${raw.replaceAll('+', ' ')}`).input).toBe('x'.repeat(18) + '\nä [1] ö');
  });

  it('reads fully percent-encoded content and padding', () => {
    const input = 'a [10] b\nb [5] c [red]\n';
    expect(read(`?content=${encodeURIComponent(compressToBase64(input))}`).input).toBe(input);
  });

  it('reads content without padding', () => {
    const input = 'a [10] b\nb [5] c [red]\n';
    const unpadded = compressToBase64(input).replace(/=+$/, '');
    expect(read(`?content=${unpadded}`).input).toBe(input);
  });

  it('ignores trailing ampersands, stray parameters and unknown keys', () => {
    const content = encodeURIComponent(compressToBase64('a [1] b'));
    const result = read(
      `?content=${content}&sankey-settings-font-size=18&=75&&unknown=1&sankey-settings-bogus=2&`,
    );
    expect(result).toEqual({input: 'a [1] b', settings: {fontSize: 18}, nodePositions: {}});
  });

  it('reads select settings given as indexes and booleans', () => {
    const content = encodeURIComponent(compressToBase64('a [1] b'));
    const result = read(
      `?content=${content}&sankey-settings-colorscheme=2&sankey-settings-node-text-placement=1&sankey-settings-node-use-colors=false&sankey-settings-flow-color-based-on-first-word=true`,
    );
    expect(result.settings).toEqual({
      colorScheme: 'paired',
      nodeTextPlacement: 'outside',
      nodeUseColors: false,
      flowColorBasedOnFirstWord: true,
    });
  });

  it('decodes v1 string settings written with URLSearchParams', () => {
    const content = encodeURIComponent(compressToBase64('a [1] b'));
    expect(
      read(
        `?content=${content}&sankey-settings-suffix=+Billion+USD&sankey-settings-prefix=%E2%82%AC`,
      ).settings,
    ).toEqual({suffix: ' Billion USD', prefix: '€'});
  });

  it('clamps out-of-range numbers and drops invalid values', () => {
    const content = encodeURIComponent(compressToBase64('a [1] b'));
    const result = read(
      `?content=${content}&sankey-settings-precision=99&sankey-settings-flow-opacity=250&sankey-settings-node-width=-3&sankey-settings-font-size=abc&sankey-settings-colorscheme=42`,
    );
    expect(result.settings).toEqual({precision: 15, flowOpacity: 100, nodeWidth: 0});
  });
});

describe('unreadable links', () => {
  it('returns undefined without content or with garbage content', () => {
    expect(readShareUrl('')).toBeUndefined();
    expect(readShareUrl('?sankey-settings-precision=3')).toBeUndefined();
    expect(readShareUrl('?content=')).toBeUndefined();
  });

  it('ignores damaged position data', () => {
    const content = encodeURIComponent(compressToBase64('a [1] b'));
    expect(read(`?content=${content}&sankey-node-positions=%%%garbage`).nodePositions).toEqual({});
  });
});

describe('unreadable content', () => {
  it('returns undefined instead of throwing when the decompressor does', () => {
    expect(() => readShareUrl('content=yaU4uk214f3Bw9UvR3Qc')).not.toThrow();
    expect(readShareUrl('content=yaU4uk214f3Bw9UvR3Qc')).toBeUndefined();
  });

  it('treats content that decodes to nothing as unreadable', () => {
    expect(readShareUrl('content=abc')).toBeUndefined();
  });

  it('refuses content that unpacks beyond the import limit', () => {
    const huge = buildShareUrl('a [1] b\n'.repeat(MAX_IMPORT_KB * 150));
    expect(huge.length).toBeLessThan(20_000);
    expect(readShareUrl(huge.slice(2))).toBeUndefined();
  });
});

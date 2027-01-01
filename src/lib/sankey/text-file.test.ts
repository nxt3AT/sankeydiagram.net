import {describe, expect, it} from 'vitest';
import {parseDiagram} from '@/lib/sankey/parser';
import {defaultSettings} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';
import {
  formatDiagramText,
  formatHeaderVersion,
  formatSettingsHeader,
  parseDiagramText,
} from '@/lib/sankey/text-file';

describe('formatHeaderVersion', () => {
  it('omits .0 for major releases and keeps non-zero minor versions', () => {
    expect(formatHeaderVersion({major: 1, minor: 0})).toBe('v1');
    expect(formatHeaderVersion({major: 1, minor: 1})).toBe('v1.1');
    expect(formatHeaderVersion({major: 2, minor: 12})).toBe('v2.12');
  });
});

describe('formatSettingsHeader', () => {
  it('returns undefined when no settings differ from defaults', () => {
    expect(formatSettingsHeader({})).toBeUndefined();
    expect(formatSettingsHeader(defaultSettings)).toBeUndefined();
  });

  it('formats only non-default settings with a v1 prefix, quoting strings and keeping primitives bare', () => {
    expect(
      formatSettingsHeader({
        precision: defaultSettings.precision,
        hideZeros: false,
        suffix: ' USD',
        colorScheme: 'paired',
        canvasWidth: 1600,
        fontSize: 22,
      }),
    ).toBe(
      '// sankey-settings v1: hidezeros=false, suffix=" USD", colorscheme=paired, canvas-width=1600, font-size=22',
    );
  });

  it('keeps special characters in string settings on a single line', () => {
    const header = formatSettingsHeader({
      prefix: 'a, "b" \\ c\nnext',
      suffix: ' € ',
    });
    expect(header).toBe('// sankey-settings v1: prefix="a, \\"b\\" \\\\ c\\nnext", suffix=" € "');
    expect(header).not.toContain('\n');
  });
});

describe('formatDiagramText and parseDiagramText round trip', () => {
  it('strips leading headers and exports only the current settings', () => {
    const body = 'A [1] B\r\n// sankey-settings v1: font-size=14\r\n';
    const input =
      '// Budget\r\n// sankey-settings v1: canvas-theme=dark\r\n// sankey-settings v1: font-size=30\r\n' +
      body;
    const content = '// Budget\r\n' + body;
    expect(formatDiagramText(input)).toBe(content);
    expect(formatDiagramText(input, defaultSettings)).toBe(content);
    expect(formatDiagramText(input, {fontSize: 26})).toBe(
      '// sankey-settings v1: font-size=26\n' + content,
    );
  });

  it('omits the header when settings are absent or all default', () => {
    const input = 'Salary [100] Budget';
    expect(formatDiagramText(input)).toBe(input);
    expect(formatDiagramText(input, defaultSettings)).toBe(input);
  });

  it('round-trips input, version, and every setting losslessly', () => {
    const allChanged: SankeySettings = {
      precision: 3,
      hideZeros: false,
      separators: true,
      prefix: '€ ',
      suffix: ' "M", approx \\1',
      hideNumbers: true,
      valueMode: 'both',
      colorScheme: 'paired',
      flowColorMode: 'source',
      flowOpacity: 75,
      flowColorBasedOnFirstWord: true,
      nodeUseColors: false,
      nodeWidth: 18,
      nodeTextBackgroundOpacity: 40,
      nodeTextPlacement: 'above',
      sortNodesByLineNumber: true,
      canvasTheme: 'dark',
      transparentBackground: true,
      canvasWidth: 1600,
      canvasHeight: 900,
      fontSize: 24,
      disableWatermark: true,
    };
    const input = '// Monthly Budget\nSalary [1500] Budget\nBudget [fill] Savings\n';
    const exported = formatDiagramText(input, allChanged);

    // Main parser ignores the comment header completely if pasted directly into the editor.
    const parsed = parseDiagram(exported);
    expect(parsed.issues).toEqual([]);
    expect(parsed.flows).toHaveLength(2);

    expect(parseDiagramText(exported)).toEqual({
      input,
      settings: allChanged,
      version: {major: 1, minor: 0},
    });
  });

  it.each([
    ['empty input', ''],
    ['single newline', '\n'],
    ['leading blank line', '\nSalary [10] Budget'],
    ['leading comment', '// Title\nSalary [10] Budget'],
    ['CRLF body', 'Salary [10] Budget\r\nBudget [10] Rent\r\n'],
  ])('preserves %s exactly across export and import', (_, input) => {
    const exported = formatDiagramText(input, {fontSize: 26});
    expect(parseDiagramText(exported)).toEqual({
      input,
      settings: {fontSize: 26},
      version: {major: 1, minor: 0},
    });
  });
});

describe('parseDiagramText versioning and soft-fail', () => {
  it('supports major and minor versions like v1, v1.0, and v1.1', () => {
    expect(parseDiagramText('// sankey-settings v1: font-size=22\na [1] b')).toEqual({
      input: 'a [1] b',
      settings: {fontSize: 22},
      version: {major: 1, minor: 0},
    });
    expect(parseDiagramText('// sankey-settings v1.0: font-size=22\na [1] b')).toEqual({
      input: 'a [1] b',
      settings: {fontSize: 22},
      version: {major: 1, minor: 0},
    });
    expect(
      parseDiagramText('// sankey-settings v1.1: font-size=22, canvas-theme=dark\na [1] b'),
    ).toEqual({
      input: 'a [1] b',
      settings: {fontSize: 22, canvasTheme: 'dark'},
      version: {major: 1, minor: 1},
    });
  });

  it('does best-effort parsing when the version is missing', () => {
    expect(
      parseDiagramText('// sankey-settings: font-size=22, canvas-theme=dark\na [1] b'),
    ).toEqual({
      input: 'a [1] b',
      settings: {fontSize: 22, canvasTheme: 'dark'},
    });
  });

  it('does best-effort parsing on unknown or future versions and soft-fails unreadable payloads', () => {
    expect(
      parseDiagramText('// sankey-settings v2: font-size=22, future-opt=foo\na [1] b'),
    ).toEqual({
      input: 'a [1] b',
      settings: {fontSize: 22},
      version: {major: 2, minor: 0},
    });

    expect(parseDiagramText('// sankey-settings v2.3: {"font-size": 22}\na [1] b')).toEqual({
      input: 'a [1] b',
      version: {major: 2, minor: 3},
    });

    expect(parseDiagramText('// sankey-settings vNext: font-size=24\na [1] b')).toEqual({
      input: 'a [1] b',
      settings: {fontSize: 24},
    });
  });

  it('soft-fails when a non-empty header has no valid settings instead of resetting defaults', () => {
    expect(parseDiagramText('// sankey-settings v1: font-size=oops\nA [1] B')).toEqual({
      input: 'A [1] B',
      version: {major: 1, minor: 0},
    });
    expect(parseDiagramText('// sankey-settings: bogus=1, font-size=oops\nA [1] B')).toEqual({
      input: 'A [1] B',
    });
  });

  it('leaves ordinary comments starting with sankey-settings untouched when no version or settings match', () => {
    const input = '// sankey-settings note: remember to export at 2x\nSalary [10] Budget';
    expect(parseDiagramText(input)).toEqual({input});
  });
});

describe('parseDiagramText', () => {
  it('leaves files without a settings header untouched', () => {
    const input = '// Just a regular comment\nSalary [100] Budget';
    expect(parseDiagramText(input)).toEqual({input});
  });

  it('handles UTF-8 BOM, CRLF endings, and a header placed after a title comment', () => {
    const text =
      '\uFEFF// Monthly budget\r\n// sankey-settings v1: canvas-theme=dark, font-size=22\r\nSalary [10] Budget\r\n';
    expect(parseDiagramText(text)).toEqual({
      input: '// Monthly budget\r\nSalary [10] Budget\r\n',
      settings: {canvasTheme: 'dark', fontSize: 22},
      version: {major: 1, minor: 0},
    });
  });

  it('ignores settings-like comments that appear after diagram flows', () => {
    const input = 'Salary [10] Budget\n// sankey-settings v1: font-size=30';
    expect(parseDiagramText(input)).toEqual({input});
  });

  it('parses an empty header so callers know to reset settings to defaults', () => {
    expect(parseDiagramText('// sankey-settings v1:\nSalary [10] Budget')).toEqual({
      input: 'Salary [10] Budget',
      settings: {},
      version: {major: 1, minor: 0},
    });
    expect(parseDiagramText('// sankey-settings:\nSalary [10] Budget')).toEqual({
      input: 'Salary [10] Budget',
      settings: {},
    });
  });

  it('merges multiple leading header lines with the first line taking precedence', () => {
    const text = [
      '// sankey-settings v1.1: font-size=24, canvas-width=1600',
      '// sankey-settings v1: font-size=14, canvas-theme=dark',
      'Salary [10] Budget',
    ].join('\n');
    expect(parseDiagramText(text)).toEqual({
      input: 'Salary [10] Budget',
      settings: {fontSize: 24, canvasWidth: 1600, canvasTheme: 'dark'},
      version: {major: 1, minor: 1},
    });
  });

  it('recovers gracefully from hand-edited, unknown, out-of-range, and malformed entries', () => {
    const text = [
      '// SANKEY-SETTINGS V1: Font-Size = 22, bogus=1, not-a-pair, canvas-width=abc, precision=99, prefix=€, suffix=" USD" extra, __proto__=1, hidezeros=false,',
      'Salary [10] Budget',
    ].join('\n');
    expect(parseDiagramText(text)).toEqual({
      input: 'Salary [10] Budget',
      settings: {fontSize: 22, precision: 15, prefix: '€', hideZeros: false},
      version: {major: 1, minor: 0},
    });
  });

  it('does not crash on unclosed quotes or invalid escape sequences', () => {
    expect(
      parseDiagramText(
        '// sankey-settings v1: font-size=22, prefix="unterminated, canvas-width=800\na [1] b',
      ),
    ).toEqual({
      input: 'a [1] b',
      settings: {fontSize: 22},
      version: {major: 1, minor: 0},
    });

    expect(parseDiagramText('// sankey-settings v1: prefix="\\q", font-size=24\na [1] b')).toEqual({
      input: 'a [1] b',
      settings: {fontSize: 24},
      version: {major: 1, minor: 0},
    });
  });
});

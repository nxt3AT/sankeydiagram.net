import {describe, expect, it} from 'vitest';
import {parseDiagram} from '@/lib/sankey/parser';
import {defaultSettings} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';
import {formatDiagramText, formatSettingsHeader, parseDiagramText} from '@/lib/sankey/text-file';

describe('formatSettingsHeader', () => {
  it('returns undefined when no settings differ from defaults', () => {
    expect(formatSettingsHeader({})).toBeUndefined();
    expect(formatSettingsHeader(defaultSettings)).toBeUndefined();
  });

  it('formats only non-default settings, quoting strings and keeping primitives bare', () => {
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
      '// sankey-settings: hidezeros=false, suffix=" USD", colorscheme=paired, canvas-width=1600, font-size=22',
    );
  });

  it('keeps special characters in string settings on a single line', () => {
    const header = formatSettingsHeader({
      prefix: 'a, "b" \\ c\nnext',
      suffix: ' € ',
    });
    expect(header).toBe('// sankey-settings: prefix="a, \\"b\\" \\\\ c\\nnext", suffix=" € "');
    expect(header).not.toContain('\n');
  });
});

describe('formatDiagramText and parseDiagramText round trip', () => {
  it('omits the header when settings are absent or all default', () => {
    const input = 'Salary [100] Budget';
    expect(formatDiagramText(input)).toBe(input);
    expect(formatDiagramText(input, defaultSettings)).toBe(input);
  });

  it('round-trips input and every setting losslessly', () => {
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
    expect(parseDiagramText(exported)).toEqual({input, settings: {fontSize: 26}});
  });
});

describe('parseDiagramText', () => {
  it('leaves files without a settings header untouched', () => {
    const input = '// Just a regular comment\nSalary [100] Budget';
    expect(parseDiagramText(input)).toEqual({input});
  });

  it('handles UTF-8 BOM, CRLF endings, and a header placed after a title comment', () => {
    const text =
      '\uFEFF// Monthly budget\r\n// sankey-settings: canvas-theme=dark, font-size=22\r\nSalary [10] Budget\r\n';
    expect(parseDiagramText(text)).toEqual({
      input: '// Monthly budget\r\nSalary [10] Budget\r\n',
      settings: {canvasTheme: 'dark', fontSize: 22},
    });
  });

  it('ignores settings-like comments that appear after diagram flows', () => {
    const input = 'Salary [10] Budget\n// sankey-settings: font-size=30';
    expect(parseDiagramText(input)).toEqual({input});
  });

  it('parses an empty header so callers know to reset settings to defaults', () => {
    expect(parseDiagramText('// sankey-settings:\nSalary [10] Budget')).toEqual({
      input: 'Salary [10] Budget',
      settings: {},
    });
  });

  it('merges multiple leading header lines with the first line taking precedence', () => {
    const text = [
      '// sankey-settings: font-size=24, canvas-width=1600',
      '// sankey-settings: font-size=14, canvas-theme=dark',
      'Salary [10] Budget',
    ].join('\n');
    expect(parseDiagramText(text)).toEqual({
      input: 'Salary [10] Budget',
      settings: {fontSize: 24, canvasWidth: 1600, canvasTheme: 'dark'},
    });
  });

  it('recovers gracefully from hand-edited, unknown, out-of-range, and malformed entries', () => {
    const text = [
      '// SANKEY-SETTINGS: Font-Size = 22, bogus=1, not-a-pair, canvas-width=abc, precision=99, prefix=€, suffix=" USD" extra, __proto__=1, hidezeros=false,',
      'Salary [10] Budget',
    ].join('\n');
    expect(parseDiagramText(text)).toEqual({
      input: 'Salary [10] Budget',
      settings: {fontSize: 22, precision: 15, prefix: '€', hideZeros: false},
    });
  });

  it('does not crash on unclosed quotes or invalid escape sequences', () => {
    expect(
      parseDiagramText(
        '// sankey-settings: font-size=22, prefix="unterminated, canvas-width=800\na [1] b',
      ),
    ).toEqual({
      input: 'a [1] b',
      settings: {fontSize: 22},
    });

    expect(parseDiagramText('// sankey-settings: prefix="\\q", font-size=24\na [1] b')).toEqual({
      input: 'a [1] b',
      settings: {fontSize: 24},
    });
  });
});

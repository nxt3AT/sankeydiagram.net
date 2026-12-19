import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {CITATION, CITATION_DOI_URL, CITATION_TEXT} from '@/lib/citation';

const cff = readFileSync('CITATION.cff', 'utf8');

function cffField(name: string): string {
  const match = cff.match(new RegExp(`^\\s*(?:-\\s+)?${name}:\\s*"([^"]+)"`, 'm'));
  if (!match) throw new Error(`Missing ${name} in CITATION.cff`);
  return match[1];
}

describe('citation metadata', () => {
  it('matches CITATION.cff', () => {
    expect(CITATION.title).toBe(cffField('title'));
    expect(CITATION.author.familyName).toBe(cffField('family-names'));
    expect(CITATION.author.givenName).toBe(cffField('given-names'));
    expect(String(CITATION.year)).toBe(cffField('date-released').slice(0, 4));
    expect(CITATION.doi).toBe(cffField('doi'));
  });

  it('builds the DOI URL and plain-text citation', () => {
    expect(CITATION_DOI_URL).toBe(`https://doi.org/${CITATION.doi}`);
    expect(CITATION_TEXT).toBe(
      `Lorenz, J. (2021). SankeyDiagram.net [Computer software]. Zenodo. ${CITATION_DOI_URL}`,
    );
  });
});

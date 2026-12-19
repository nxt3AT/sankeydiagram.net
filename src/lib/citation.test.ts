import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {CITATION, CITATION_BIBTEX, CITATION_DOI_URL, CITATION_TEXT} from '@/lib/citation';

const cff = readFileSync('CITATION.cff', 'utf8');
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function cffField(name: string): string {
  const match = cff.match(new RegExp(`^\\s*(?:-\\s+)?${name}:\\s*"([^"]+)"`, 'm'));
  if (!match) throw new Error(`Missing ${name} in CITATION.cff`);
  return match[1];
}

describe('citation metadata', () => {
  it('matches CITATION.cff', () => {
    const [year, month] = cffField('date-released').split('-');
    expect(CITATION.title).toBe(cffField('title'));
    expect(CITATION.author.familyName).toBe(cffField('family-names'));
    expect(CITATION.author.givenName).toBe(cffField('given-names'));
    expect(String(CITATION.year)).toBe(year);
    expect(CITATION.month).toBe(MONTHS[Number(month) - 1]);
    expect(CITATION.doi).toBe(cffField('doi'));
  });

  it('builds the DOI URL and plain-text citation', () => {
    expect(CITATION_DOI_URL).toBe(`https://doi.org/${CITATION.doi}`);
    expect(CITATION_TEXT).toBe(
      `Lorenz, J. (2021). SankeyDiagram.net [Computer software]. Zenodo. ${CITATION_DOI_URL}`,
    );
  });

  it('builds a BibTeX software entry', () => {
    expect(CITATION_BIBTEX).toBe(`@software{Lorenz_SankeyDiagram_net_2021,
  author = {Lorenz, Jonas},
  title = {{SankeyDiagram.net}},
  month = dec,
  year = {2021},
  publisher = {Zenodo},
  doi = {10.5281/zenodo.22033733},
  url = {https://doi.org/10.5281/zenodo.22033733}
}`);
  });
});

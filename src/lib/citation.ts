/** Software citation metadata, matching `CITATION.cff` at the repository root. */
export const CITATION = {
  author: {familyName: 'Lorenz', givenName: 'Jonas'},
  year: 2021,
  month: 'dec',
  title: 'SankeyDiagram.net',
  publisher: 'Zenodo',
  doi: '10.5281/zenodo.22033733',
} as const;

export const CITATION_DOI_URL = `https://doi.org/${CITATION.doi}`;

export const CITATION_TEXT = `${CITATION.author.familyName}, ${CITATION.author.givenName[0]}. (${CITATION.year}). ${CITATION.title} [Computer software]. ${CITATION.publisher}. ${CITATION_DOI_URL}`;

export const CITATION_BIBTEX = [
  `@software{${CITATION.author.familyName}_${CITATION.title.replaceAll(/[^A-Za-z0-9]+/g, '_')}_${CITATION.year},`,
  `  author = {${CITATION.author.familyName}, ${CITATION.author.givenName}},`,
  `  title = {{${CITATION.title}}},`,
  `  month = ${CITATION.month},`,
  `  year = {${CITATION.year}},`,
  `  publisher = {${CITATION.publisher}},`,
  `  doi = {${CITATION.doi}},`,
  `  url = {${CITATION_DOI_URL}}`,
  '}',
].join('\n');

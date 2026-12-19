/** Software citation metadata, matching `CITATION.cff` at the repository root. */
export const CITATION = {
  author: {familyName: 'Lorenz', givenName: 'Jonas'},
  year: 2021,
  title: 'SankeyDiagram.net',
  publisher: 'Zenodo',
  doi: '10.5281/zenodo.22033733',
} as const;

export const CITATION_DOI_URL = `https://doi.org/${CITATION.doi}`;

export const CITATION_TEXT = `${CITATION.author.familyName}, ${CITATION.author.givenName[0]}. (${CITATION.year}). ${CITATION.title} [Computer software]. ${CITATION.publisher}. ${CITATION_DOI_URL}`;

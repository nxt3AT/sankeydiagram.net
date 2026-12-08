const DOI = '10.5281/zenodo.22033733';

export function Citation() {
  return (
    <p>
      Lorenz, J. (2021). <cite>SankeyDiagram.net</cite> [Computer software]. Zenodo.{' '}
      <a href={`https://doi.org/${DOI}`} className='underline'>
        https://doi.org/{DOI}
      </a>
    </p>
  );
}

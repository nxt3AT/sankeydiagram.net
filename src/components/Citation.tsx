import {CITATION, CITATION_DOI_URL} from '@/lib/citation';

export function Citation() {
  return (
    <p>
      {CITATION.author.familyName}, {CITATION.author.givenName[0]}. ({CITATION.year}).{' '}
      <cite>{CITATION.title}</cite> [Computer software]. {CITATION.publisher}.{' '}
      <a href={CITATION_DOI_URL} className='underline'>
        {CITATION_DOI_URL}
      </a>
    </p>
  );
}

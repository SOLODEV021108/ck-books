import type { BookItem, SearchFilters } from '../../types';

// Official Crossref API — millions of publisher-registered ISBN books, textbooks & scholarly monographs
// Free, no API key required, CORS-enabled (access-control-allow-origin: *)
export async function searchCrossrefBooks(filters: SearchFilters, rows = 14): Promise<BookItem[]> {
  const params = new URLSearchParams({
    filter: filters.yearFrom ? `type:book,from-pub-date:${filters.yearFrom}` : 'type:book',
    rows: String(rows),
    offset: String(((filters.page || 1) - 1) * rows),
  });
  const q = [filters.query, filters.category].filter(Boolean).join(' ').trim();
  if (q) params.set('query', q);
  if (filters.sort === 'latest') {
    params.set('sort', 'published');
    params.set('order', 'desc');
  }

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 11000);
  try {
    const res = await fetch(`https://api.crossref.org/works?${params.toString()}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Crossref HTTP ${res.status}`);
    const data = await res.json();
    const items: any[] = data.message?.items || [];
    return items
      .filter((it) => Array.isArray(it.title) && it.title[0])
      .map((it): BookItem => {
        const title = String(it.title[0]);
        const isbns: string[] = it.ISBN || [];
        const isbn13 = isbns.find((x) => x.replace(/[^0-9X]/gi, '').length === 13);
        const isbn10 = isbns.find((x) => x.replace(/[^0-9X]/gi, '').length === 10);
        const dateParts = it.published?.['date-parts']?.[0] || it['published-print']?.['date-parts']?.[0] || it.created?.['date-parts']?.[0];
        const year = dateParts?.[0] ? Number(dateParts[0]) : undefined;
        const pubDate = dateParts?.length
          ? `${dateParts[0]}-${String(dateParts[1] || 1).padStart(2, '0')}-${String(dateParts[2] || 1).padStart(2, '0')}`
          : undefined;
        const authors = (it.author || [])
          .slice(0, 3)
          .map((a: any) => [a.given, a.family].filter(Boolean).join(' ').trim())
          .filter(Boolean);

        return {
          id: `crossref:${it.DOI || title.slice(0, 30)}`,
          title,
          subtitle: Array.isArray(it.subtitle) ? it.subtitle[0] : undefined,
          authors: authors.length ? authors : [it.publisher || 'Publisher Record'],
          publisher: it.publisher,
          publishedDate: pubDate,
          publishedYear: year,
          isbn13,
          isbn10,
          language: it.language || 'en',
          categories: (it.subject || []).slice(0, 4),
          description: `Registered published book record via Crossref.${it.DOI ? ` DOI: ${it.DOI}` : ''}${it.publisher ? ` Publisher: ${it.publisher}.` : ''}`,
          cover: isbn13 ? `https://covers.openlibrary.org/b/isbn/${isbn13}-M.jpg` : undefined,
          mediaType: 'ebook',
          provider: 'crossref',
          providers: ['crossref'],
          accessStatus: 'Metadata Only',
          accessUrl: it.URL || (it.DOI ? `https://doi.org/${it.DOI}` : undefined),
        };
      });
  } finally {
    clearTimeout(t);
  }
}

export async function pingCrossref(): Promise<number> {
  const t0 = performance.now();
  const res = await fetch('https://api.crossref.org/works?filter=type:book&rows=1&query=science');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Math.round(performance.now() - t0);
}

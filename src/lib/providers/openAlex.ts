import type { BookItem, SearchFilters } from '../../types';

// OpenAlex provides legitimate open-access academic books & monographs (free, CORS-friendly)
export async function searchOpenAlexBooks(filters: SearchFilters): Promise<BookItem[]> {
  const params = new URLSearchParams({
    filter: 'type:book,open_access.is_oa:true',
    per_page: '12',
    page: String(filters.page || 1),
  });
  const q = [filters.query, filters.category].filter(Boolean).join(' ').trim();
  if (q) params.set('search', q);
  if (filters.sort === 'latest') params.set('sort', 'publication_date:desc');
  else if (filters.sort === 'popular') params.set('sort', 'cited_by_count:desc');

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(`https://api.openalex.org/works?${params.toString()}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`OpenAlex HTTP ${res.status}`);
    const data = await res.json();
    return (data.results || []).map((w: any): BookItem => ({
      id: `openalex:${(w.id || '').split('/').pop()}`,
      title: w.title || 'Academic Book',
      authors: (w.authorships || []).slice(0, 3).map((a: any) => a.author?.display_name).filter(Boolean),
      publisher: w.primary_location?.source?.display_name || undefined,
      publishedDate: w.publication_date,
      publishedYear: w.publication_year,
      isbn13: w.doi ? undefined : undefined,
      language: w.language || 'en',
      categories: (w.concepts || []).slice(0, 3).map((c: any) => c.display_name),
      description: `Open-access scholarly book/monograph (${w.cited_by_count || 0} citations).${w.doi ? ` DOI: ${w.doi}` : ''}`,
      mediaType: 'ebook',
      provider: 'openalex',
      providers: ['openalex'],
      accessStatus: 'Read Online',
      accessUrl: w.open_access?.oa_url || w.doi || w.id,
      downloads: w.cited_by_count || 0,
    }));
  } finally {
    clearTimeout(t);
  }
}

export async function pingOpenAlex(): Promise<number> {
  const t0 = performance.now();
  const res = await fetch('https://api.openalex.org/works?filter=type:book,open_access.is_oa:true&per_page=1');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Math.round(performance.now() - t0);
}

import type { BookItem, SearchFilters } from '../../types';

export async function searchGutendex(filters: SearchFilters): Promise<BookItem[]> {
  const params = new URLSearchParams({ page: String(filters.page || 1) });
  if (filters.query) params.set('search', filters.query);
  if (filters.category) params.set('topic', filters.category);
  if (filters.language) params.set('languages', filters.language);

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch(`https://gutendex.com/books/?${params.toString()}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Gutendex HTTP ${res.status}`);
    const data = await res.json();
    return (data.results || []).slice(0, 16).map((b: any): BookItem => ({
      id: `gutendex:${b.id}`,
      gutenbergId: b.id,
      title: b.title,
      authors: (b.authors || []).map((a: any) => a.name) || ['Unknown Author'],
      language: (b.languages || ['en'])[0],
      categories: (b.subjects || []).slice(0, 4),
      description: `Project Gutenberg public-domain classic (${(b.download_count || 0).toLocaleString()} downloads).`,
      cover: b.formats?.['image/jpeg'] || undefined,
      mediaType: 'ebook',
      provider: 'gutendex',
      providers: ['gutendex'],
      accessStatus: 'Read Free',
      accessUrl: b.formats?.['text/html'] || `https://www.gutenberg.org/ebooks/${b.id}`,
      formats: b.formats || {},
      downloads: b.download_count || 0,
    }));
  } finally {
    clearTimeout(t);
  }
}

export async function pingGutendex(): Promise<number> {
  const t0 = performance.now();
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch('https://gutendex.com/books/?page=1', { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Math.round(performance.now() - t0);
  } finally {
    clearTimeout(t);
  }
}

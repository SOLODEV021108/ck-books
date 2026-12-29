import type { BookItem, SearchFilters, AccessStatus } from '../../types';

export async function searchGoogleBooks(filters: SearchFilters, apiKey?: string): Promise<BookItem[]> {
  const key = (apiKey || import.meta.env.VITE_GOOGLE_BOOKS_API_KEY || '').trim();
  const qParts: string[] = [];
  if (filters.query) qParts.push(filters.query);
  if (filters.category) qParts.push(`subject:${filters.category}`);
  const params = new URLSearchParams({
    q: qParts.join(' ') || 'bestsellers 2026',
    startIndex: String(((filters.page || 1) - 1) * 16),
    maxResults: '16',
  });
  if (filters.sort === 'latest') params.set('orderBy', 'newest');
  if (key) params.set('key', key);

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params.toString()}`, { signal: ctrl.signal });
    if (res.status === 429) throw new Error('Google Books quota exceeded — add your free API key in Settings.');
    if (!res.ok) throw new Error(`Google Books HTTP ${res.status}`);
    const data = await res.json();
    return (data.items || []).map((v: any): BookItem => {
      const info = v.volumeInfo || {};
      const access = v.accessInfo || {};
      const sale = v.saleInfo || {};
      const ids: any[] = info.industryIdentifiers || [];
      const isbn13 = ids.find((x) => x.type === 'ISBN_13')?.identifier;
      const isbn10 = ids.find((x) => x.type === 'ISBN_10')?.identifier;

      let accessStatus: AccessStatus = 'Metadata Only';
      if (access.publicDomain && (access.epub?.isAvailable || access.pdf?.isAvailable)) accessStatus = 'Download Free';
      else if (access.viewability === 'ALL_PAGES') accessStatus = 'Read Free';
      else if (access.viewability === 'PARTIAL') accessStatus = 'Preview Available';
      else if (sale.saleability === 'FOR_SALE') accessStatus = 'Purchase Required';

      const pd = info.publishedDate || '';
      return {
        id: `google:${v.id}`,
        title: info.title || 'Untitled',
        subtitle: info.subtitle,
        authors: info.authors || ['Unknown Author'],
        publisher: info.publisher,
        publishedDate: pd,
        publishedYear: pd ? Number(pd.slice(0, 4)) || undefined : undefined,
        isbn10,
        isbn13,
        language: info.language || 'en',
        pageCount: info.pageCount,
        categories: info.categories || [],
        description: info.description || 'Catalogue entry from Google Books.',
        cover: (info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '').replace('http://', 'https://') || undefined,
        mediaType: 'ebook',
        provider: 'google',
        providers: ['google'],
        accessStatus,
        accessUrl: sale.buyLink || access.webReaderLink || info.previewLink || info.infoLink,
        rating: info.averageRating,
        ratingsCount: info.ratingsCount || 0,
      };
    });
  } finally {
    clearTimeout(t);
  }
}

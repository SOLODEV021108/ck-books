import type { BookItem, SearchFilters } from '../../types';

// MangaDex official metadata API (requires optional CORS proxy on strict browser origins)
export async function searchMangaDex(filters: SearchFilters, corsProxyUrl?: string): Promise<BookItem[]> {
  const params = new URLSearchParams({
    limit: '12',
    'includes[]': 'cover_art',
  });
  params.append('includes[]', 'author');
  if (filters.query) params.set('title', filters.query);
  if (filters.sort === 'latest') params.set('order[year]', 'desc');
  else params.set('order[followedCount]', 'desc');

  const rawUrl = `https://api.mangadex.org/manga?${params.toString()}`;
  const url = corsProxyUrl ? `${corsProxyUrl}${encodeURIComponent(rawUrl)}` : rawUrl;

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`MangaDex HTTP ${res.status}`);
    const data = await res.json();
    return (data.data || []).map((m: any): BookItem => {
      const attrs = m.attributes || {};
      const title = attrs.title?.en || Object.values(attrs.title || {})[0] || 'Untitled Manga';
      const desc = attrs.description?.en || '';
      const coverRel = (m.relationships || []).find((r: any) => r.type === 'cover_art');
      const authorRel = (m.relationships || []).find((r: any) => r.type === 'author');
      const fileName = coverRel?.attributes?.fileName;
      return {
        id: `mangadex:${m.id}`,
        title: String(title),
        authors: [authorRel?.attributes?.name || 'Manga Author'],
        publishedYear: attrs.year || undefined,
        publishedDate: attrs.year ? `${attrs.year}-01-01` : undefined,
        language: attrs.originalLanguage || 'ja',
        categories: (attrs.tags || []).slice(0, 4).map((tg: any) => tg.attributes?.name?.en).filter(Boolean),
        description: String(desc).slice(0, 420) || 'Manga / Manhwa entry from MangaDex.',
        cover: fileName ? `https://uploads.mangadex.org/covers/${m.id}/${fileName}.256.jpg` : undefined,
        mediaType: 'manga',
        provider: 'mangadex',
        providers: ['mangadex'],
        accessStatus: 'Read Online',
        accessUrl: `https://mangadex.org/title/${m.id}`,
      };
    });
  } finally {
    clearTimeout(t);
  }
}

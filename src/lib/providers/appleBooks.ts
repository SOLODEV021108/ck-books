import type { AccessStatus, BookItem, SearchFilters } from '../../types';

// Official Apple Books / iTunes Search API
// Free, NO API key required, CORS-enabled (Access-Control-Allow-Origin: *)
// Returns real modern bestsellers, 2024–2026 releases, HD covers, ratings, descriptions & official store links.
async function fetchJson(url: string, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Apple Books HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

function stripHtml(s?: string): string {
  return String(s || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#xa0;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export async function searchAppleBooks(filters: SearchFilters, limit = 20): Promise<BookItem[]> {
  const term = [filters.query, filters.category].filter(Boolean).join(' ').trim() || 'bestselling books 2026';
  const entity = filters.mediaType === 'audiobook' ? 'audiobook' : 'ebook';
  const media = filters.mediaType === 'audiobook' ? 'audiobook' : 'ebook';
  const params = new URLSearchParams({
    term,
    media,
    entity,
    limit: String(limit),
    country: 'US',
  });

  const data = await fetchJson(`https://itunes.apple.com/search?${params.toString()}`);
  const results: any[] = data.results || [];
  return results
    .filter((r) => r.trackName || r.collectionName)
    .map((r): BookItem => {
      const isAudio = entity === 'audiobook';
      const title = r.trackName || r.collectionName || 'Untitled';
      const author = r.artistName || 'Unknown Author';
      const release = r.releaseDate ? String(r.releaseDate).slice(0, 10) : undefined;
      const year = release ? Number(release.slice(0, 4)) : undefined;
      const priceNum = Number(r.price ?? r.collectionPrice ?? 0);
      let accessStatus: AccessStatus = 'Metadata Only';
      if (isAudio) accessStatus = 'Audiobook Available';
      else if (priceNum === 0 || /free/i.test(String(r.formattedPrice || ''))) accessStatus = 'Download Free';
      else accessStatus = 'Purchase Required';

      const hiCover = String(r.artworkUrl100 || r.artworkUrl60 || '').replace(/\/\d+x\d+bb\.jpg/i, '/600x600bb.jpg') || undefined;
      const priceLabel = priceNum === 0 ? 'Free on Apple Books' : r.formattedPrice ? `${r.formattedPrice} on Apple Books` : '';

      return {
        id: `apple:${r.trackId || r.collectionId || title}`,
        title,
        authors: [author],
        publishedDate: release,
        publishedYear: year,
        categories: (r.genres || []).filter((g: string) => g !== 'Books' && g !== 'Audiobooks').slice(0, 4),
        description: `${priceLabel ? `[${priceLabel}] ` : ''}${stripHtml(r.description).slice(0, 600) || 'Official book record from Apple Books.'}`,
        cover: hiCover,
        mediaType: isAudio ? 'audiobook' : 'ebook',
        provider: 'applebooks',
        providers: ['applebooks'],
        accessStatus,
        accessUrl: r.trackViewUrl || r.collectionViewUrl,
        rating: r.averageUserRating ? Number(Number(r.averageUserRating).toFixed(2)) : undefined,
        ratingsCount: r.userRatingCount || 0,
        isHumanNarrated: isAudio ? true : undefined,
      };
    });
}

// Fast live autocomplete for the top search bar (real book titles & covers as you type!)
export async function suggestAppleBooks(query: string, limit = 6): Promise<BookItem[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];
  return searchAppleBooks({ query: clean }, limit).catch(() => []);
}

export async function pingAppleBooks(): Promise<number> {
  const t0 = performance.now();
  await fetchJson('https://itunes.apple.com/search?media=ebook&entity=ebook&limit=1&term=dune', 8000);
  return Math.round(performance.now() - t0);
}

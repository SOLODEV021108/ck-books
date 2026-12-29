import type { AppSettings, BookItem, ProviderHealth, ProviderId, SearchFilters } from '../../types';
import { PROVIDERS_META } from '../constants';
import { searchOpenLibrary, pingOpenLibrary, lookupOpenLibraryByISBN } from './openLibrary';
import { searchAppleBooks, pingAppleBooks } from './appleBooks';
import { searchArchiveBooks, searchLibriVoxAudiobooks, pingArchive } from './internetArchive';
import { searchGutendex, pingGutendex } from './gutendex';
import { searchGoogleBooks } from './googleBooks';
import { searchOpenAlexBooks, pingOpenAlex } from './openAlex';
import { searchCrossrefBooks, pingCrossref } from './crossref';
import { searchStandardEbooks } from './standardEbooks';
import { searchMangaDex } from './mangaDex';
import { SAMPLE_CLASSICS } from '../sampleBooks';

// Simple in-memory search result cache (5 min TTL)
const cache = new Map<string, { ts: number; data: BookItem[] }>();
const TTL_MS = 5 * 60 * 1000;

// Lightweight search analytics stored in localStorage
export function logSearchQuery(query: string, resultCount: number, errors: string[]) {
  if (!query.trim()) return;
  try {
    const raw = localStorage.getItem('nexus_search_analytics_v1');
    const arr = raw ? JSON.parse(raw) : [];
    arr.unshift({ query: query.trim(), resultCount, errors, ts: Date.now() });
    localStorage.setItem('nexus_search_analytics_v1', JSON.stringify(arr.slice(0, 60)));
  } catch {}
}

export function getSearchAnalytics(): { query: string; resultCount: number; errors: string[]; ts: number }[] {
  try {
    return JSON.parse(localStorage.getItem('nexus_search_analytics_v1') || '[]');
  } catch {
    return [];
  }
}

export function deduplicateBooks(items: BookItem[]): { items: BookItem[]; mergedDuplicates: number } {
  const byKey = new Map<string, BookItem>();
  let mergedDuplicates = 0;

  const makeKey = (b: BookItem) => {
    if (b.isbn13) return `isbn13:${b.isbn13.replace(/[^0-9X]/gi, '')}`;
    if (b.isbn10) return `isbn10:${b.isbn10.replace(/[^0-9X]/gi, '')}`;
    const normTitle = b.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
    const normAuthor = (b.authors[0] || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
    return `ta:${normTitle}|${normAuthor}|${b.mediaType}`;
  };

  for (const item of items) {
    const key = makeKey(item);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { ...item, providers: item.providers || [item.provider], editions: item.accessUrl ? [{ label: PROVIDERS_META[item.provider]?.name || item.provider, isbn: item.isbn13 || item.isbn10, year: item.publishedYear, publisher: item.publisher, provider: item.provider, accessStatus: item.accessStatus, accessUrl: item.accessUrl }] : [] });
    } else {
      mergedDuplicates++;
      const mergedProviders = Array.from(new Set([...(existing.providers || [existing.provider]), item.provider]));
      existing.providers = mergedProviders;
      if (!existing.cover && item.cover) existing.cover = item.cover;
      if ((!existing.description || existing.description.length < 40) && item.description) existing.description = item.description;
      if (!existing.isbn13 && item.isbn13) existing.isbn13 = item.isbn13;
      if (!existing.rating && item.rating) { existing.rating = item.rating; existing.ratingsCount = item.ratingsCount; }
      if (!existing.archiveId && item.archiveId) existing.archiveId = item.archiveId;
      if ((!existing.iaIds || !existing.iaIds.length) && item.iaIds?.length) existing.iaIds = item.iaIds;
      if (item.accessUrl) {
        existing.editions = [
          ...(existing.editions || []),
          {
            label: PROVIDERS_META[item.provider]?.name || item.provider,
            isbn: item.isbn13 || item.isbn10,
            year: item.publishedYear,
            publisher: item.publisher,
            provider: item.provider,
            accessStatus: item.accessStatus,
            accessUrl: item.accessUrl,
          },
        ];
      }
      // Prefer more accessible status
      const priority: Record<string, number> = {
        'Read Free': 9, 'Download Free': 8, 'Audiobook Available': 8, 'Read Online': 7,
        'Borrow': 6, 'Preview Available': 5, 'Subscription Required': 4, 'Purchase Required': 3, 'Metadata Only': 1,
      };
      if ((priority[item.accessStatus] || 0) > (priority[existing.accessStatus] || 0)) {
        existing.accessStatus = item.accessStatus;
        existing.accessUrl = item.accessUrl;
      }
    }
  }
  return { items: Array.from(byKey.values()), mergedDuplicates };
}

function sortBooks(items: BookItem[], sort: SearchFilters['sort']): BookItem[] {
  const arr = [...items];
  switch (sort) {
    case 'latest':
      return arr.sort((a, b) => (b.publishedYear || 0) - (a.publishedYear || 0) || (b.publishedDate || '').localeCompare(a.publishedDate || ''));
    case 'oldest':
      return arr.sort((a, b) => (a.publishedYear || 9999) - (b.publishedYear || 9999));
    case 'popular':
      return arr.sort((a, b) => (b.downloads || b.ratingsCount || 0) - (a.downloads || a.ratingsCount || 0));
    case 'rating':
      return arr.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    case 'reviews':
      return arr.sort((a, b) => (b.ratingsCount || 0) - (a.ratingsCount || 0));
    default:
      return arr;
  }
}

export interface UnifiedSearchResult {
  items: BookItem[];
  mergedDuplicates: number;
  providerStatus: Record<string, 'ok' | 'error'>;
  errors: string[];
}

export async function unifiedSearch(filters: SearchFilters, settings: AppSettings): Promise<UnifiedSearchResult> {
  const enabled = new Set<ProviderId>(settings.enabledProviders || ['applebooks', 'openlibrary', 'archive', 'librivox', 'gutendex', 'openalex', 'crossref', 'standardebooks', 'google']);
  const cacheKey = JSON.stringify({ filters, enabled: [...enabled].sort(), hasGKey: Boolean(settings.googleBooksKey) });
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.ts < TTL_MS) {
    return { items: hit.data, mergedDuplicates: 0, providerStatus: {}, errors: [] };
  }

  const jobs: { id: ProviderId; run: () => Promise<BookItem[]> }[] = [];
  const onlyAudio = filters.mediaType === 'audiobook';
  const onlyManga = filters.mediaType === 'manga';

  if (onlyAudio) {
    if (enabled.has('applebooks')) jobs.push({ id: 'applebooks', run: () => searchAppleBooks({ ...filters, mediaType: 'audiobook' }, 14) });
    if (enabled.has('librivox')) jobs.push({ id: 'librivox', run: () => searchLibriVoxAudiobooks(filters, 24) });
  } else if (onlyManga) {
    if (enabled.has('applebooks')) jobs.push({ id: 'applebooks', run: () => searchAppleBooks({ ...filters, query: `${filters.query || ''} ${filters.category || 'manga'}`.trim() }, 12) });
    if (enabled.has('openlibrary')) jobs.push({ id: 'openlibrary', run: () => searchOpenLibrary({ ...filters, category: filters.category || 'manga' }, 20) });
    if (enabled.has('archive')) jobs.push({ id: 'archive', run: () => searchArchiveBooks({ ...filters, category: 'comics' }, 12) });
    if (enabled.has('mangadex') && settings.corsProxyUrl) jobs.push({ id: 'mangadex', run: () => searchMangaDex(filters, settings.corsProxyUrl) });
  } else {
    if (enabled.has('applebooks')) jobs.push({ id: 'applebooks', run: () => searchAppleBooks(filters, 20) });
    if (enabled.has('openlibrary')) jobs.push({ id: 'openlibrary', run: () => searchOpenLibrary(filters, 20) });
    if (enabled.has('archive')) jobs.push({ id: 'archive', run: () => searchArchiveBooks(filters, 12) });
    if (enabled.has('librivox')) jobs.push({ id: 'librivox', run: () => searchLibriVoxAudiobooks(filters, 8) });
    if (enabled.has('openalex')) jobs.push({ id: 'openalex', run: () => searchOpenAlexBooks(filters) });
    if (enabled.has('crossref')) jobs.push({ id: 'crossref', run: () => searchCrossrefBooks(filters, 12) });
    if (enabled.has('standardebooks')) jobs.push({ id: 'standardebooks', run: () => searchStandardEbooks(filters.query || filters.category || '') });
    if (filters.query && /^[0-9X-]{10,17}$/i.test(filters.query.trim())) {
      jobs.push({ id: 'openlibrary', run: async () => { const b = await lookupOpenLibraryByISBN(filters.query); return b ? [b] : []; } });
    }
    if (enabled.has('google') && (settings.googleBooksKey || import.meta.env.VITE_GOOGLE_BOOKS_API_KEY)) {
      jobs.push({ id: 'google', run: () => searchGoogleBooks(filters, settings.googleBooksKey) });
    }
    if (enabled.has('gutendex') && (filters.page || 1) === 1) {
      jobs.push({ id: 'gutendex', run: () => searchGutendex(filters) });
    }
  }

  const settled = await Promise.allSettled(jobs.map((j) => j.run()));
  const raw: BookItem[] = [];
  const providerStatus: Record<string, 'ok' | 'error'> = {};
  const errors: string[] = [];

  settled.forEach((r, i) => {
    const id = jobs[i].id;
    if (r.status === 'fulfilled') {
      providerStatus[id] = 'ok';
      raw.push(...r.value);
    } else {
      providerStatus[id] = 'error';
      const msg = String(r.reason?.message || 'failed');
      if (!/abort/i.test(msg)) errors.push(`${PROVIDERS_META[id]?.name || id}: ${msg}`);
    }
  });

  if (!onlyAudio && !onlyManga && (!filters.query || SAMPLE_CLASSICS[0].title.toLowerCase().includes(filters.query.toLowerCase()))) {
    raw.unshift(...SAMPLE_CLASSICS);
  }

  let { items, mergedDuplicates } = deduplicateBooks(raw);
  if (filters.accessFilter) items = items.filter((b) => b.accessStatus === filters.accessFilter);
  if (filters.mediaType) items = items.filter((b) => b.mediaType === filters.mediaType);
  items = sortBooks(items, filters.sort || 'relevance');

  cache.set(cacheKey, { ts: Date.now(), data: items });
  logSearchQuery(filters.query || filters.category || 'browse', items.length, errors);
  return { items, mergedDuplicates, providerStatus, errors };
}

export async function runAllHealthChecks(settings: AppSettings): Promise<ProviderHealth[]> {
  const checks: ProviderHealth[] = [];
  const testOne = async (id: ProviderId, fn: () => Promise<number>) => {
    try {
      const ms = await fn();
      checks.push({ id, name: PROVIDERS_META[id].name, status: ms > 4000 ? 'degraded' : 'online', latencyMs: ms, message: `HTTP 200 (${ms} ms)`, checkedAt: Date.now() });
    } catch (e: any) {
      checks.push({ id, name: PROVIDERS_META[id].name, status: 'offline', message: e?.message || 'Unreachable', checkedAt: Date.now() });
    }
  };

  await Promise.all([
    testOne('applebooks', pingAppleBooks),
    testOne('openlibrary', pingOpenLibrary),
    testOne('archive', pingArchive),
    testOne('librivox', pingArchive),
    testOne('openalex', pingOpenAlex),
    testOne('crossref', pingCrossref),
    testOne('gutendex', pingGutendex),
  ]);

  checks.push({
    id: 'google',
    name: 'Google Books',
    status: settings.googleBooksKey || import.meta.env.VITE_GOOGLE_BOOKS_API_KEY ? 'online' : 'needs_key',
    message: settings.googleBooksKey || import.meta.env.VITE_GOOGLE_BOOKS_API_KEY ? 'API key configured' : 'Add free key to avoid 429 quota limits',
    checkedAt: Date.now(),
  });
  checks.push({
    id: 'standardebooks',
    name: 'Standard Ebooks',
    status: 'online',
    message: 'Direct legal download links active',
    checkedAt: Date.now(),
  });
  checks.push({
    id: 'mangadex',
    name: 'MangaDex',
    status: settings.corsProxyUrl ? 'online' : 'needs_key',
    message: settings.corsProxyUrl ? 'CORS proxy configured' : 'Add optional CORS proxy in Settings for browser fetches',
    checkedAt: Date.now(),
  });
  return checks;
}

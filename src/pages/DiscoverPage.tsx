import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Layers, AlertCircle } from 'lucide-react';
import type { AccessStatus, BookItem, SearchFilters } from '../types';
import { CATEGORIES, PROVIDERS_META } from '../lib/constants';
import { unifiedSearch } from '../lib/providers';
import { useSettings } from '../contexts/SettingsContext';
import { BookCard } from '../components/BookCard';
import { SkeletonGrid } from '../components/SkeletonGrid';

export const DiscoverPage: React.FC<{ onSelectBook: (b: BookItem) => void }> = ({ onSelectBook }) => {
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState<SearchFilters>({
    query: params.get('q') || '',
    category: params.get('category') || '',
    sort: 'relevance',
    accessFilter: '',
    mediaType: '',
    yearFrom: '',
    language: '',
    page: 1,
  });
  const [items, setItems] = useState<BookItem[]>([]);
  const [dups, setDups] = useState(0);
  const [status, setStatus] = useState<Record<string, 'ok' | 'error'>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setFilters((f) => ({
      ...f,
      query: params.get('q') || '',
      category: params.get('category') || '',
      page: 1,
    }));
  }, [params]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    unifiedSearch(filters, settings).then((res) => {
      if (!active) return;
      setItems((prev) => ((filters.page || 1) > 1 ? [...prev, ...res.items] : res.items));
      setDups(res.mergedDuplicates);
      setStatus(res.providerStatus);
      setErrors(res.errors);
      setLoading(false);
    });
    return () => { active = false; };
  }, [filters, settings]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Universal Search &amp; Discover</h1>
          <p className="text-sm nx-muted mt-1">Parallel search across all enabled legitimate providers with ISBN deduplication &amp; edition merging.</p>
        </div>
        {dups > 0 && (
          <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" /> Merged {dups} duplicate editions
          </span>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl border nx-surface p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <input
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value, page: 1 })}
            placeholder="Title, author, ISBN-10/13, keyword…"
            className="lg:col-span-2 rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500"
          />
          <select value={filters.category} onChange={(e) => { setFilters({ ...filters, category: e.target.value, page: 1 }); setParams(e.target.value ? { category: e.target.value } : {}); }} className="rounded-xl border nx-surface-2 px-3 py-2 text-sm">
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.query}>{c.name}</option>)}
          </select>
          <select value={filters.mediaType} onChange={(e) => setFilters({ ...filters, mediaType: e.target.value as any, page: 1 })} className="rounded-xl border nx-surface-2 px-3 py-2 text-sm">
            <option value="">All Formats</option>
            <option value="ebook">eBooks</option>
            <option value="audiobook">Audiobooks</option>
            <option value="manga">Manga &amp; Comics</option>
          </select>
          <select value={filters.accessFilter} onChange={(e) => setFilters({ ...filters, accessFilter: e.target.value as AccessStatus | '', page: 1 })} className="rounded-xl border nx-surface-2 px-3 py-2 text-sm">
            <option value="">Any Access</option>
            <option value="Read Free">Read Free</option>
            <option value="Download Free">Download Free</option>
            <option value="Read Online">Read Online</option>
            <option value="Borrow">Borrow</option>
            <option value="Preview Available">Preview Available</option>
            <option value="Audiobook Available">Audiobook Available</option>
            <option value="Metadata Only">Metadata Only</option>
          </select>
          <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value as any, page: 1 })} className="rounded-xl border nx-surface-2 px-3 py-2 text-sm">
            <option value="relevance">Relevance</option>
            <option value="latest">Latest First</option>
            <option value="popular">Most Popular</option>
            <option value="rating">Highest Rated</option>
            <option value="reviews">Most Reviewed</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={filters.language || ''} onChange={(e) => setFilters({ ...filters, language: e.target.value, page: 1 })} className="rounded-lg border nx-surface-2 px-2.5 py-1 text-xs">
            <option value="">🌍 All Languages</option>
            <option value="eng">English</option>
            <option value="hin">Hindi (हिन्दी)</option>
            <option value="spa">Spanish (Español)</option>
            <option value="fre">French (Français)</option>
            <option value="ger">German (Deutsch)</option>
            <option value="jpn">Japanese (日本語)</option>
            <option value="kor">Korean (한국어)</option>
            <option value="chi">Chinese (中文)</option>
            <option value="ara">Arabic (العربية)</option>
            <option value="por">Portuguese</option>
            <option value="rus">Russian</option>
            <option value="ita">Italian</option>
          </select>
          <span className="nx-muted flex items-center gap-1"><SlidersHorizontal className="w-3.5 h-3.5" /> Providers:</span>
          {(Object.keys(status).length ? Object.entries(status) : settings.enabledProviders.map((p) => [p, 'ok'] as [string, 'ok'])).map(([pid, st]) => (
            <span key={pid} className={`px-2 py-0.5 rounded-full border ${st === 'ok' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 'border-rose-500/30 bg-rose-500/10 text-rose-400'}`}>
              {PROVIDERS_META[pid as keyof typeof PROVIDERS_META]?.badge || pid} {st === 'ok' ? '●' : '×'}
            </span>
          ))}
        </div>
      </div>

      {errors.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Partial provider notice: {errors.join(' • ')}</span>
        </div>
      )}

      {loading && (filters.page || 1) === 1 ? (
        <SkeletonGrid count={15} />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed nx-surface p-12 text-center nx-muted">
          No matching books found. Try clearing a filter or enabling additional providers in Settings.
        </div>
      ) : (
        <>
          <p className="text-xs nx-muted">Showing {items.length} unique titles</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {items.map((b) => <BookCard key={b.id} book={b} onClick={onSelectBook} />)}
          </div>
          <div className="flex justify-center pt-4">
            <button onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))} disabled={loading} className="px-6 py-2.5 rounded-xl border nx-surface-2 hover:border-emerald-500 text-sm font-semibold cursor-pointer disabled:opacity-50">
              {loading ? 'Loading more…' : 'Load More Results'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

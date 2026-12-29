import React, { useEffect, useState } from 'react';
import { Calendar, Sparkles } from 'lucide-react';
import type { BookItem } from '../types';
import { searchOpenLibrary } from '../lib/providers/openLibrary';
import { searchAppleBooks } from '../lib/providers/appleBooks';
import { searchGoogleBooks } from '../lib/providers/googleBooks';
import { fetchNYTBestsellers } from '../lib/providers/nytBooks';
import { deduplicateBooks } from '../lib/providers';
import { useSettings } from '../contexts/SettingsContext';
import { BookCard } from '../components/BookCard';
import { SkeletonGrid } from '../components/SkeletonGrid';

export const NewReleasesPage: React.FC<{ onSelectBook: (b: BookItem) => void }> = ({ onSelectBook }) => {
  const { settings } = useSettings();
  const [yearTab, setYearTab] = useState<'2026' | '2027' | '2025' | 'popular'>('2026');
  const [sortBy, setSortBy] = useState<'latest' | 'popular' | 'rating'>('latest');
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const jobs: Promise<BookItem[]>[] = [
      searchAppleBooks({
        query: yearTab === 'popular' ? 'bestseller books' : yearTab === '2027' ? '2027 upcoming books' : `new books ${yearTab}`,
        sort: sortBy,
      }, 20),
      searchOpenLibrary({
        query: yearTab === 'popular' ? 'bestseller' : yearTab,
        yearFrom: yearTab === '2027' ? '2027' : yearTab === '2026' ? '2026' : '2025',
        sort: sortBy === 'latest' ? 'latest' : sortBy === 'rating' ? 'rating' : 'popular',
      }, 16),
    ];
    if (settings.googleBooksKey || import.meta.env.VITE_GOOGLE_BOOKS_API_KEY) {
      jobs.push(searchGoogleBooks({ query: yearTab === '2027' ? 'upcoming 2027 books' : 'new books 2026', sort: 'latest' }, settings.googleBooksKey));
    }
    if (settings.nytBooksKey && (yearTab === 'popular' || yearTab === '2026')) {
      jobs.push(fetchNYTBestsellers(settings.nytBooksKey));
    }
    Promise.allSettled(jobs).then((res) => {
      if (!active) return;
      const raw: BookItem[] = [];
      res.forEach((r) => { if (r.status === 'fulfilled') raw.push(...r.value); });
      const { items } = deduplicateBooks(raw);
      items.sort((a, b) =>
        sortBy === 'latest'
          ? (b.publishedDate || String(b.publishedYear || '')).localeCompare(a.publishedDate || String(a.publishedYear || ''))
          : sortBy === 'rating'
          ? (b.rating || 0) - (a.rating || 0)
          : (b.ratingsCount || 0) - (a.ratingsCount || 0)
      );
      setBooks(items);
      setLoading(false);
    });
    return () => { active = false; };
  }, [yearTab, sortBy, settings.googleBooksKey]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-emerald-400" /> New Releases Engine
          </h1>
          <p className="text-sm nx-muted mt-1">
            Sorted by actual publication date (never confused with catalogue upload date). Connect a Google Books API key in Settings for even richer commercial releases.
          </p>
        </div>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="rounded-xl border nx-surface-2 px-3 py-2 text-sm">
          <option value="latest">Latest Publication Date First</option>
          <option value="popular">Most Popular</option>
          <option value="rating">Highest Rated</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { k: '2026', label: 'Latest 2026 Releases' },
          { k: '2027', label: 'Upcoming 2027 Announced' },
          { k: '2025', label: '2025 Editions' },
          { k: 'popular', label: 'Trending & Bestsellers' },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setYearTab(t.k as any)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer flex items-center gap-1.5 ${
              yearTab === t.k ? 'nx-accent-bg border-emerald-500' : 'nx-surface hover:border-emerald-500/50'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {loading ? <SkeletonGrid count={15} /> : books.length === 0 ? (
        <div className="rounded-2xl border border-dashed nx-surface p-12 text-center nx-muted">
          No indexed editions returned for {yearTab} yet from active providers. Add a Google Books API key in Settings for expanded commercial release coverage.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {books.map((b) => <BookCard key={b.id} book={b} onClick={onSelectBook} />)}
        </div>
      )}
    </div>
  );
};

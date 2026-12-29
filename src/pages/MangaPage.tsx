import React, { useEffect, useState } from 'react';
import { BookImage } from 'lucide-react';
import type { BookItem } from '../types';
import { searchOpenLibrary } from '../lib/providers/openLibrary';
import { searchArchiveBooks } from '../lib/providers/internetArchive';
import { searchMangaDex } from '../lib/providers/mangaDex';
import { deduplicateBooks } from '../lib/providers';
import { useSettings } from '../contexts/SettingsContext';
import { BookCard } from '../components/BookCard';
import { SkeletonGrid } from '../components/SkeletonGrid';

export const MangaPage: React.FC<{ onSelectBook: (b: BookItem) => void }> = ({ onSelectBook }) => {
  const { settings } = useSettings();
  const [tab, setTab] = useState<'manga' | 'manhwa' | 'comics' | 'graphic novels'>('manga');
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const jobs: Promise<BookItem[]>[] = [
      searchOpenLibrary({ query: '', category: tab, sort: 'popular' }, 20),
      searchArchiveBooks({ query: tab, sort: 'popular' }, 10),
    ];
    if (settings.corsProxyUrl) jobs.push(searchMangaDex({ query: tab, sort: 'popular' }, settings.corsProxyUrl));
    Promise.allSettled(jobs).then((res) => {
      if (!active) return;
      const raw: BookItem[] = [];
      res.forEach((r) => { if (r.status === 'fulfilled') raw.push(...r.value.map((b) => ({ ...b, mediaType: 'manga' as const }))); });
      setBooks(deduplicateBooks(raw).items);
      setLoading(false);
    });
    return () => { active = false; };
  }, [tab, settings.corsProxyUrl]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
          <BookImage className="w-7 h-7 text-emerald-400" /> Manga, Manhwa &amp; Comics
        </h1>
        <p className="text-sm nx-muted mt-1">
          Powered by Open Library &amp; Internet Archive{settings.corsProxyUrl ? ' + MangaDex' : ' (add an optional CORS Proxy in Settings to also pull live MangaDex metadata)'}.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['manga', 'manhwa', 'comics', 'graphic novels'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border capitalize cursor-pointer ${tab === t ? 'nx-accent-bg border-emerald-500' : 'nx-surface hover:border-emerald-500/50'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? <SkeletonGrid count={15} /> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {books.map((b) => <BookCard key={b.id} book={b} onClick={onSelectBook} />)}
        </div>
      )}
    </div>
  );
};

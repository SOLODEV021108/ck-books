import React, { useEffect, useState } from 'react';
import { Headphones } from 'lucide-react';
import type { BookItem } from '../types';
import { searchLibriVoxAudiobooks } from '../lib/providers/internetArchive';
import { BookCard } from '../components/BookCard';
import { SkeletonGrid } from '../components/SkeletonGrid';

const AUDIO_TOPICS = ['', 'sherlock holmes', 'science fiction', 'jane austen', 'philosophy', 'mystery', 'history', 'short stories'];

export const AudiobooksPage: React.FC<{ onSelectBook: (b: BookItem) => void }> = ({ onSelectBook }) => {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const [page, setPage] = useState(1);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    searchLibriVoxAudiobooks({ query: query || topic, page, sort: 'popular' }, 20)
      .then((res) => {
        if (!active) return;
        setBooks(res);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [query, topic, page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
          <Headphones className="w-7 h-7 text-emerald-400" /> Audiobooks
        </h1>
        <p className="text-sm nx-muted mt-1">
          Full-length human-narrated MP3 audiobooks from LibriVox &amp; Internet Archive — zero DRM, instant streaming with sleep timer, speed control (0.5×–3×), and chapter queue.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1); }}
          placeholder="Search audiobooks, authors, or classics…"
          className="flex-1 min-w-[240px] max-w-md rounded-xl border nx-surface-2 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
        />
        <div className="flex flex-wrap gap-1.5">
          {AUDIO_TOPICS.map((t) => (
            <button
              key={t || 'all'}
              onClick={() => { setTopic(t); setQuery(''); setPage(1); }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer capitalize ${topic === t && !query ? 'nx-accent-bg border-emerald-500' : 'nx-surface hover:border-emerald-500/50'}`}
            >
              {t || 'Top Downloads'}
            </button>
          ))}
        </div>
      </div>

      {loading ? <SkeletonGrid count={15} /> : books.length === 0 ? (
        <div className="rounded-2xl border border-dashed nx-surface p-12 text-center nx-muted">
          No audiobooks matched your search. Try another author or topic.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {books.map((b) => <BookCard key={b.id} book={b} onClick={onSelectBook} />)}
        </div>
      )}

      <div className="flex justify-center gap-3">
        {page > 1 && <button onClick={() => setPage((p) => p - 1)} className="px-4 py-2 rounded-xl border nx-surface-2 text-sm cursor-pointer">← Previous</button>}
        <button onClick={() => setPage((p) => p + 1)} className="px-4 py-2 rounded-xl border nx-surface-2 text-sm cursor-pointer">Next →</button>
      </div>
    </div>
  );
};

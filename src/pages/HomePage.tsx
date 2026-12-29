import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play, BookOpen, Sparkles } from 'lucide-react';
import type { BookItem } from '../types';
import { CATEGORIES } from '../lib/constants';
import { searchOpenLibrary } from '../lib/providers/openLibrary';
import { searchAppleBooks } from '../lib/providers/appleBooks';
import { searchLibriVoxAudiobooks } from '../lib/providers/internetArchive';
import { SAMPLE_CLASSICS } from '../lib/sampleBooks';
import { useLibrary } from '../contexts/LibraryContext';
import { BookCard } from '../components/BookCard';
import { SkeletonGrid } from '../components/SkeletonGrid';

interface Props {
  onSelectBook: (b: BookItem) => void;
  onReadBook: (b: BookItem) => void;
}

export const HomePage: React.FC<Props> = ({ onSelectBook, onReadBook }) => {
  const { library, progress, listening } = useLibrary();
  const [latest, setLatest] = useState<BookItem[]>([]);
  const [trending, setTrending] = useState<BookItem[]>([]);
  const [fiction, setFiction] = useState<BookItem[]>([]);
  const [nonfiction, setNonfiction] = useState<BookItem[]>([]);
  const [audiobooks, setAudiobooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      searchAppleBooks({ query: 'new fiction 2026' }, 10),
      searchAppleBooks({ query: 'bestseller' }, 10),
      searchOpenLibrary({ query: '', category: 'fiction', sort: 'popular' }, 5),
      searchAppleBooks({ query: 'psychology self help' }, 5),
      searchLibriVoxAudiobooks({ query: '', sort: 'popular' }, 10),
    ]).then(([l, t, f, nf, au]) => {
      if (!active) return;
      if (l.status === 'fulfilled') setLatest(l.value);
      if (t.status === 'fulfilled') setTrending([SAMPLE_CLASSICS[0], ...t.value.slice(0, 9)]);
      if (f.status === 'fulfilled') setFiction(f.value);
      if (nf.status === 'fulfilled') setNonfiction(nf.value);
      if (au.status === 'fulfilled') setAudiobooks(au.value);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const continueReading = library.filter((e) => e.book.mediaType !== 'audiobook' && e.shelf === 'reading').slice(0, 5);
  const continueListening = library.filter((e) => e.book.mediaType === 'audiobook').slice(0, 5);

  const Section: React.FC<{ title: string; to?: string; books: BookItem[]; sub?: string }> = ({ title, to, books, sub }) => (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{title}</h2>
          {sub && <p className="text-xs nx-muted">{sub}</p>}
        </div>
        {to && (
          <Link to={to} className="text-xs font-semibold text-emerald-400 hover:underline flex items-center gap-1 shrink-0">
            See all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
      {loading ? <SkeletonGrid count={5} /> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {books.map((b) => <BookCard key={b.id} book={b} onClick={onSelectBook} />)}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="rounded-3xl border nx-surface overflow-hidden relative p-7 lg:p-10 bg-gradient-to-br from-emerald-950/60 via-[#12151c] to-[#0b0d11]">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" /> Global Multi-Provider Digital Library
          </div>
          <h1 className="text-3xl lg:text-5xl font-extrabold tracking-tight leading-[1.1]">
            Read like Kindle. <span className="text-emerald-400">Listen like Audible.</span>
          </h1>
          <p className="text-sm lg:text-base nx-muted leading-relaxed">
            Search Open Library, Internet Archive, Project Gutenberg, LibriVox, OpenAlex academic books, Standard Ebooks &amp; Google Books in one unified platform. Read EPUB, PDF &amp; TXT with highlights, notes, dictionary lookup, and AI guidance.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button onClick={() => onReadBook(SAMPLE_CLASSICS[0])} className="nx-accent-bg px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 cursor-pointer">
              <BookOpen className="w-4 h-4" /> Start Reading Now
            </button>
            <Link to="/audiobooks" className="border nx-surface-2 px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 hover:border-emerald-500">
              <Play className="w-4 h-4 text-emerald-400" /> Explore Audiobooks
            </Link>
            <Link to="/new-releases" className="px-4 py-2.5 rounded-xl text-sm font-semibold text-emerald-400 hover:underline">
              2026–2027 Releases →
            </Link>
          </div>
        </div>
      </section>

      {/* Continue Reading */}
      {continueReading.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Continue Reading</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {continueReading.map((e) => {
              const pct = progress[e.book.id]?.pct || 0;
              return (
                <div key={e.book.id} onClick={() => onReadBook(e.book)} className="flex gap-3 p-3 rounded-xl border nx-surface cursor-pointer hover:border-emerald-500/60">
                  <div className="w-12 h-[72px] rounded-md overflow-hidden bg-slate-800 shrink-0">
                    {e.book.cover && <img src={e.book.cover} alt="" className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{e.book.title}</p>
                    <p className="text-xs nx-muted truncate mb-2">{e.book.authors[0]}</p>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-[11px] nx-muted mt-1">{pct}% completed</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Continue Listening */}
      {continueListening.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Continue Listening</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {continueListening.map((e) => {
              const lp = listening[e.book.id];
              return (
                <div key={e.book.id} onClick={() => onSelectBook(e.book)} className="flex gap-3 p-3 rounded-xl border nx-surface cursor-pointer hover:border-emerald-500/60">
                  <div className="w-12 h-12 rounded-md overflow-hidden bg-slate-800 shrink-0">
                    {e.book.cover && <img src={e.book.cover} alt="" className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{e.book.title}</p>
                    <p className="text-xs nx-muted truncate">Track {(lp?.trackIdx || 0) + 1} • Human-Narrated</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <Section title="Latest Releases (2025–2026)" sub="Real new releases with HD covers via Apple Books & Open Library" to="/new-releases" books={latest} />
      <Section title="Trending Books" sub="Most popular titles across connected catalogues" to="/discover" books={trending} />
      <Section title="New & Popular Audiobooks" sub="Free human-narrated MP3 streams via LibriVox & Internet Archive" to="/audiobooks" books={audiobooks} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <section className="space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold">Popular Fiction</h2>
            <Link to="/discover?category=fiction" className="text-xs text-emerald-400 hover:underline">More →</Link>
          </div>
          {loading ? <SkeletonGrid count={3} /> : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {fiction.slice(0, 3).map((b) => <BookCard key={b.id} book={b} onClick={onSelectBook} />)}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold">Psychology &amp; Nonfiction</h2>
            <Link to="/discover?category=psychology" className="text-xs text-emerald-400 hover:underline">More →</Link>
          </div>
          {loading ? <SkeletonGrid count={3} /> : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {nonfiction.slice(0, 3).map((b) => <BookCard key={b.id} book={b} onClick={onSelectBook} />)}
            </div>
          )}
        </section>
      </div>

      {/* Explore by Genre */}
      <section className="space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold">Explore by Genre</h2>
          <Link to="/categories" className="text-xs text-emerald-400 hover:underline">All {CATEGORIES.length} categories →</Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.slice(0, 18).map((c) => (
            <Link
              key={c.slug}
              to={`/discover?category=${encodeURIComponent(c.query)}`}
              className="px-3.5 py-2 rounded-xl border nx-surface text-xs font-medium hover:border-emerald-500 hover:text-emerald-400 transition-colors"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

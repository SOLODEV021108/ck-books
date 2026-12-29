import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Play, Plus, BookOpen } from 'lucide-react';
import type { BookItem } from '../types';
import { CATEGORIES } from '../lib/constants';
import { searchAppleBooks } from '../lib/providers/appleBooks';
import { searchOpenLibrary } from '../lib/providers/openLibrary';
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
  const { library, progress, addOrUpdateBook } = useLibrary();
  const [heroIdx, setHeroIdx] = useState(0);
  const [latest, setLatest] = useState<BookItem[]>([]);
  const [trending, setTrending] = useState<BookItem[]>([]);
  const [fiction, setFiction] = useState<BookItem[]>([]);
  const [nonfiction, setNonfiction] = useState<BookItem[]>([]);
  const [audiobooks, setAudiobooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      searchAppleBooks({ query: 'bestselling fiction 2026' }, 12),
      searchAppleBooks({ query: 'popular books' }, 12),
      searchOpenLibrary({ query: '', category: 'fiction', sort: 'popular' }, 12),
      searchAppleBooks({ query: 'psychology philosophy business' }, 12),
      searchLibriVoxAudiobooks({ query: '', sort: 'popular' }, 12),
    ]).then(([l, t, f, nf, au]) => {
      if (!active) return;
      if (l.status === 'fulfilled') setLatest(l.value);
      if (t.status === 'fulfilled') setTrending([SAMPLE_CLASSICS[0], ...t.value.slice(0, 11)]);
      if (f.status === 'fulfilled') setFiction(f.value);
      if (nf.status === 'fulfilled') setNonfiction(nf.value);
      if (au.status === 'fulfilled') setAudiobooks(au.value);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const heroPool = [SAMPLE_CLASSICS[0], ...latest.filter((b) => b.cover && b.description).slice(0, 4)];
  const hero = heroPool[heroIdx % Math.max(1, heroPool.length)] || SAMPLE_CLASSICS[0];

  useEffect(() => {
    if (heroPool.length <= 1) return;
    const t = window.setInterval(() => setHeroIdx((i) => (i + 1) % heroPool.length), 7500);
    return () => window.clearInterval(t);
  }, [heroPool.length]);

  const continueReading = library.filter((e) => e.book.mediaType !== 'audiobook' && e.shelf === 'reading').slice(0, 6);

  const Shelf: React.FC<{ title: string; subtitle?: string; to?: string; books: BookItem[] }> = ({ title, subtitle, to, books }) => (
    <section className="space-y-3.5">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h2 className="text-[22px] font-bold tracking-tight flex items-center gap-1.5">
            {title}
            {to && (
              <Link to={to} className="inline-flex items-center nx-muted hover:text-white transition-colors">
                <ChevronRight className="w-5 h-5" />
              </Link>
            )}
          </h2>
          {subtitle && <p className="text-xs nx-muted mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {loading ? <SkeletonGrid count={6} /> : (
        <div className="atv-shelf">
          {books.map((b) => <BookCard key={b.id} book={b} onClick={onSelectBook} />)}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-11">
      {/* Apple TV+ Full-Bleed Cinematic Hero Spotlight */}
      <section className="relative rounded-[28px] overflow-hidden border border-white/10 min-h-[430px] lg:min-h-[500px] flex items-end shadow-2xl shadow-black/60 bg-[#0b0b0e]">
        {hero.cover && (
          <img
            src={hero.cover}
            alt=""
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45 transition-all duration-700"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-transparent" />

        <div className="relative z-10 w-full p-7 sm:p-10 lg:p-14 grid grid-cols-1 md:grid-cols-[1fr_240px] gap-8 items-end">
          <div className="space-y-4 max-w-2xl">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
              <span>{hero.mediaType === 'audiobook' ? 'Featured Audiobook' : 'CK Books Spotlight'}</span>
              {hero.publishedYear && <span>• {hero.publishedYear}</span>}
              {hero.rating && <span>• ★ {hero.rating}</span>}
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.03em] leading-[1.06] text-white">
              {hero.title}
            </h1>

            <p className="text-sm sm:text-base text-white/80 font-medium">
              {hero.authors.join(', ')}
            </p>

            <p className="text-sm sm:text-[15px] text-white/75 line-clamp-3 leading-relaxed max-w-xl">
              {hero.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => (hero.sampleChapters?.length ? onReadBook(hero) : onSelectBook(hero))}
                className="px-6 py-3 rounded-full bg-white text-black font-semibold text-sm flex items-center gap-2 hover:bg-white/90 transition-transform active:scale-95 cursor-pointer"
              >
                {hero.sampleChapters?.length ? <BookOpen className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                {hero.sampleChapters?.length ? 'Read Now' : 'View Book & Details'}
              </button>
              <button
                onClick={() => addOrUpdateBook(hero, 'want')}
                className="px-5 py-3 rounded-full atv-glass border text-white font-semibold text-sm flex items-center gap-2 hover:bg-white/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Up Next
              </button>
            </div>

            {/* Hero Carousel Indicators */}
            <div className="flex gap-1.5 pt-3">
              {heroPool.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setHeroIdx(i)}
                  aria-label={`Spotlight ${i + 1}`}
                  className={`h-1 rounded-full transition-all cursor-pointer ${i === heroIdx % heroPool.length ? 'w-8 bg-white' : 'w-2 bg-white/30 hover:bg-white/60'}`}
                />
              ))}
            </div>
          </div>

          {hero.cover && (
            <div
              onClick={() => onSelectBook(hero)}
              className="hidden md:block aspect-[2/3] w-56 rounded-2xl overflow-hidden shadow-[0_30px_70px_rgba(0,0,0,0.75)] border border-white/20 cursor-pointer hover:scale-[1.03] transition-transform"
            >
              <img src={hero.cover} alt={hero.title} className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </section>

      {/* Up Next / Continue Reading */}
      {continueReading.length > 0 && (
        <section className="space-y-3.5">
          <h2 className="text-[22px] font-bold tracking-tight">Up Next</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {continueReading.map((e) => {
              const pct = progress[e.book.id]?.pct || 0;
              return (
                <div
                  key={e.book.id}
                  onClick={() => onReadBook(e.book)}
                  className="flex gap-4 p-3 rounded-2xl border nx-surface cursor-pointer hover:bg-white/[0.06] transition-colors"
                >
                  <div className="w-14 h-20 rounded-lg overflow-hidden bg-white/5 shrink-0">
                    {e.book.cover && <img src={e.book.cover} alt="" className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <p className="text-sm font-semibold truncate">{e.book.title}</p>
                    <p className="text-xs nx-muted truncate mb-2">{e.book.authors[0]}</p>
                    <div className="h-1 rounded-full bg-white/15 overflow-hidden">
                      <div className="h-full bg-white rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-[11px] nx-muted mt-1">{pct}% read</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <Shelf title="Top New Releases" subtitle="2025–2026 books with HD artwork & full descriptions" to="/new-releases" books={latest} />
      <Shelf title="Trending Now" subtitle="Most talked-about titles across global catalogues" to="/discover" books={trending} />
      <Shelf title="Human-Narrated Audiobooks" subtitle="Free public-domain streaming via LibriVox & Internet Archive" to="/audiobooks" books={audiobooks} />
      <Shelf title="Open Library Classics & Fiction" subtitle="Borrowable & free public-domain editions worldwide" to="/discover?category=fiction" books={fiction} />
      <Shelf title="Mind, Philosophy & Business" subtitle="Deep nonfiction & ideas for curious readers" to="/discover?category=psychology" books={nonfiction} />

      {/* Browse Genres */}
      <section className="space-y-3.5 pb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold tracking-tight">Explore Genres</h2>
          <Link to="/categories" className="text-xs nx-muted hover:text-white">All {CATEGORIES.length} →</Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.slice(0, 18).map((c) => (
            <Link
              key={c.slug}
              to={`/discover?category=${encodeURIComponent(c.query)}`}
              className="px-4 py-2 rounded-full border nx-surface text-xs font-medium hover:bg-white hover:text-black transition-colors"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

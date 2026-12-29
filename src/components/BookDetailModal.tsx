import React, { useEffect, useState } from 'react';
import {
  X, BookOpen, Headphones, Heart, ExternalLink, Sparkles,
  Plus, Star, Check, ListPlus, Trash2, Download,
} from 'lucide-react';
import type { BookItem, ShelfStatus } from '../types';
import { ACCESS_BADGE_STYLES, PROVIDERS_META } from '../lib/constants';
import { useLibrary } from '../contexts/LibraryContext';
import { useAudio } from '../contexts/AudioContext';
import { buildLegalAccessLinks } from '../lib/providers/nytBooks';
import { enrichBookDetails } from '../lib/providers/enrichDescription';

interface Props {
  book: BookItem | null;
  onClose: () => void;
  onRead: (book: BookItem, startTts?: boolean) => void;
  onAskAI: (book: BookItem) => void;
}

export const BookDetailModal: React.FC<Props> = ({ book, onClose, onRead, onAskAI }) => {
  const { library, collections, reviews, addOrUpdateBook, removeBook, toggleFavorite, toggleBookInCollection, saveReview } = useLibrary();
  const { playAudiobook, enqueue } = useAudio();
  const [reviewText, setReviewText] = useState('');
  const [ratingVal, setRatingVal] = useState(5);
  const [enriched, setEnriched] = useState<{ description: string; subjects?: string[]; firstSentence?: string } | null>(null);
  const [loadingDesc, setLoadingDesc] = useState(false);

  useEffect(() => {
    if (!book) { setEnriched(null); return; }
    let active = true;
    setEnriched(null);
    setLoadingDesc(true);
    enrichBookDetails(book)
      .then((res) => { if (active) setEnriched(res); })
      .finally(() => { if (active) setLoadingDesc(false); });
    return () => { active = false; };
  }, [book?.id]);

  if (!book) return null;
  const entry = library.find((e) => e.book.id === book.id);
  const myReview = reviews.find((r) => r.bookId === book.id);
  const badgeClass = ACCESS_BADGE_STYLES[book.accessStatus] || ACCESS_BADGE_STYLES['Metadata Only'];
  const canReadInside = Boolean(
    book.sampleChapters?.length ||
    book.provider === 'uploaded' ||
    book.archiveId ||
    book.iaIds?.length ||
    book.accessStatus === 'Read Free'
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border nx-surface shadow-2xl p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full border nx-surface-2 grid place-items-center hover:border-emerald-500 cursor-pointer"
          aria-label="Close details"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6">
          <div>
            <div className="aspect-[2/3] rounded-xl overflow-hidden bg-slate-900 border nx-surface-2 shadow-lg">
              {book.cover ? (
                <img src={book.cover} alt={book.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full p-4 flex flex-col justify-between bg-gradient-to-br from-emerald-950 to-slate-950">
                  <span className="text-[10px] uppercase text-emerald-400 font-semibold">{book.mediaType}</span>
                  <p className="font-serif-book font-semibold text-white">{book.title}</p>
                  <p className="text-xs text-slate-400">{book.authors[0]}</p>
                </div>
              )}
            </div>
            {(book.isbn13 || book.isbn10) && (
              <div className="mt-3 text-[11px] nx-muted space-y-0.5">
                {book.isbn13 && <p>ISBN-13: <span className="text-white/80">{book.isbn13}</span></p>}
                {book.isbn10 && <p>ISBN-10: <span className="text-white/80">{book.isbn10}</span></p>}
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2 pr-8">
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badgeClass}`}>
                {book.accessStatus}
              </span>
              {book.mediaType === 'audiobook' && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                  {book.isHumanNarrated ? 'Human-Narrated' : 'Audio'}
                </span>
              )}
              <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/10 nx-muted">
                {PROVIDERS_META[book.provider]?.name || book.provider}
              </span>
            </div>

            <h2 className="text-2xl font-bold font-serif-book leading-tight pr-8">{book.title}</h2>
            {book.subtitle && <p className="text-sm nx-muted mt-1">{book.subtitle}</p>}
            <p className="text-sm mt-2">
              by <span className="font-semibold text-emerald-400">{book.authors.join(', ') || 'Unknown Author'}</span>
              {book.publishedYear && <span className="nx-muted"> • {book.publishedDate || book.publishedYear}</span>}
              {book.pageCount && <span className="nx-muted"> • {book.pageCount} pages</span>}
              {book.publisher && <span className="nx-muted"> • {book.publisher}</span>}
            </p>

            {book.rating && (
              <div className="flex items-center gap-1.5 mt-2 text-sm">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span className="font-semibold">{book.rating}</span>
                {book.ratingsCount ? <span className="nx-muted text-xs">({book.ratingsCount.toLocaleString()} ratings)</span> : null}
              </div>
            )}

            <div className="text-sm leading-relaxed opacity-90 mt-4 max-h-48 overflow-y-auto pr-1 space-y-2">
              {loadingDesc && !enriched ? (
                <p className="nx-muted text-xs">Loading full description from Open Library / Wikipedia…</p>
              ) : (
                <>
                  <p className="whitespace-pre-line">{enriched?.description || book.description || 'No description provided by source.'}</p>
                  {enriched?.firstSentence && (
                    <p className="text-xs italic nx-muted border-l-2 border-white/25 pl-3">
                      Opening line: “{enriched.firstSentence}”
                    </p>
                  )}
                </>
              )}
            </div>

            {(enriched?.subjects?.length || book.categories.length > 0) && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {Array.from(new Set([...book.categories, ...(enriched?.subjects || [])])).slice(0, 8).map((c) => (
                  <span key={c} className="text-[11px] px-2 py-0.5 rounded-full nx-surface-2 border nx-muted">{c}</span>
                ))}
              </div>
            )}

            {/* Primary Action Buttons */}
            <div className="flex flex-wrap gap-2 mt-5">
              {book.mediaType === 'audiobook' ? (
                <>
                  <button onClick={() => { playAudiobook(book); onClose(); }} className="nx-accent-bg px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer">
                    <Headphones className="w-4 h-4" /> Play Audiobook
                  </button>
                  <button onClick={() => enqueue(book)} className="border nx-surface-2 px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 hover:border-emerald-500 cursor-pointer">
                    <ListPlus className="w-4 h-4" /> Add to Queue
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => { onRead(book, false); onClose(); }}
                    className="nx-accent-bg px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" /> {canReadInside ? 'Read in Kindle Reader' : 'Open Preview / Info'}
                  </button>
                  {canReadInside && (
                    <button
                      onClick={() => { onRead(book, true); onClose(); }}
                      className="border nx-surface-2 px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 hover:border-emerald-500 cursor-pointer"
                    >
                      <Headphones className="w-4 h-4" /> Read Aloud (TTS)
                    </button>
                  )}
                </>
              )}

              <button
                onClick={() => toggleFavorite(book)}
                className={`border px-3 py-2 rounded-xl text-sm flex items-center gap-1.5 cursor-pointer ${entry?.favorite ? 'border-rose-500/50 bg-rose-500/15 text-rose-400' : 'nx-surface-2 hover:border-rose-400'}`}
              >
                <Heart className={`w-4 h-4 ${entry?.favorite ? 'fill-current' : ''}`} /> {entry?.favorite ? 'Favorited' : 'Favorite'}
              </button>

              <button
                onClick={() => { onAskAI(book); onClose(); }}
                className="border nx-surface-2 px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 hover:border-emerald-500 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" /> Ask AI
              </button>

              {book.accessUrl && (
                <a
                  href={book.accessUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border nx-surface-2 px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 hover:border-emerald-500"
                >
                  <ExternalLink className="w-4 h-4" /> {book.accessStatus === 'Borrow' ? 'Borrow Legally' : book.accessStatus === 'Purchase Required' ? 'View Store' : 'Open Source'}
                </a>
              )}

              {(book.accessStatus === 'Read Free' || book.accessStatus === 'Download Free') && (book.formats?.['application/epub+zip'] || book.archiveId || book.iaIds?.[0]) && (
                <a
                  href={
                    book.formats?.['application/epub+zip'] ||
                    `https://archive.org/details/${encodeURIComponent(book.archiveId || book.iaIds![0])}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 hover:bg-emerald-500/20"
                >
                  <Download className="w-4 h-4" /> {book.formats?.['application/epub+zip'] ? 'Download EPUB (Free)' : 'Free Downloads (EPUB/PDF)'}
                </a>
              )}
            </div>

            {/* Shelf Selector */}
            <div className="mt-5 pt-4 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs nx-muted font-medium">Shelf:</span>
                {(['want', 'reading', 'completed', 'abandoned'] as ShelfStatus[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => addOrUpdateBook(book, s)}
                    className={`text-xs px-2.5 py-1 rounded-lg border capitalize cursor-pointer flex items-center gap-1 ${entry?.shelf === s ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400 font-semibold' : 'nx-surface-2 hover:border-white/30'}`}
                  >
                    {entry?.shelf === s && <Check className="w-3 h-3" />}
                    {s === 'want' ? 'Want to Read' : s === 'reading' ? 'Reading' : s}
                  </button>
                ))}
                {entry && (
                  <button onClick={() => { removeBook(book.id); onClose(); }} className="ml-auto text-xs text-rose-400 hover:underline flex items-center gap-1 cursor-pointer">
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>

              {collections.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                  <span className="text-xs nx-muted font-medium">Collections:</span>
                  {collections.map((c) => {
                    const inCol = c.bookIds.includes(book.id);
                    return (
                      <button
                        key={c.id}
                        onClick={() => { addOrUpdateBook(book); toggleBookInCollection(c.id, book.id); }}
                        className={`text-[11px] px-2 py-0.5 rounded-full border cursor-pointer flex items-center gap-1 ${inCol ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400' : 'nx-surface-2 nx-muted'}`}
                      >
                        <Plus className="w-2.5 h-2.5" /> {c.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Editions */}
            {book.editions && book.editions.length > 1 && (
              <div className="mt-4 pt-4 border-t border-white/10">
                <h4 className="text-xs font-semibold uppercase tracking-wider nx-muted mb-2">Available Editions &amp; Providers</h4>
                <div className="space-y-1.5">
                  {book.editions.map((ed, i) => (
                    <a
                      key={i}
                      href={ed.accessUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between text-xs p-2 rounded-lg nx-surface-2 border hover:border-emerald-500/50"
                    >
                      <span>{ed.label} {ed.year ? `(${ed.year})` : ''}</span>
                      <span className="text-emerald-400 font-medium">{ed.accessStatus} ↗</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Authorized Where to Buy, Borrow or Download Legally */}
            <div className="mt-5 pt-4 border-t border-white/10">
              <h4 className="text-xs font-semibold uppercase tracking-wider nx-muted mb-2.5">
                Where to Read, Borrow or Buy Legally
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {buildLegalAccessLinks(book).map((lnk) => (
                  <a
                    key={lnk.label}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`p-2 rounded-xl border text-left transition-colors hover:border-emerald-500/60 ${
                      lnk.category === 'free'
                        ? 'border-emerald-500/35 bg-emerald-500/10'
                        : lnk.category === 'borrow'
                        ? 'border-indigo-500/25 bg-indigo-500/10'
                        : 'nx-surface-2'
                    }`}
                  >
                    <p className="text-xs font-semibold truncate flex items-center justify-between gap-1">
                      <span>{lnk.label}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                    </p>
                    <p className="text-[10px] nx-muted truncate mt-0.5">{lnk.note}</p>
                  </a>
                ))}
              </div>
            </div>

            {/* Personal Rating & Review */}
            <div className="mt-4 pt-4 border-t border-white/10">
              <h4 className="text-xs font-semibold uppercase tracking-wider nx-muted mb-2">Your Rating &amp; Review</h4>
              {myReview ? (
                <div className="p-3 rounded-xl nx-surface-2 border text-sm">
                  <div className="flex items-center gap-1 mb-1">
                    {Array.from({ length: myReview.rating }).map((_, i) => <Star key={i} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />)}
                  </div>
                  <p className="opacity-90">{myReview.body}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setRatingVal(n)} className="cursor-pointer">
                        <Star className={`w-4 h-4 ${n <= ratingVal ? 'text-amber-400 fill-amber-400' : 'text-slate-600'}`} />
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder="Write a quick review or takeaway…"
                      className="flex-1 rounded-lg border nx-surface-2 px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
                    />
                    <button
                      onClick={() => { if (reviewText.trim()) { saveReview(book.id, ratingVal, reviewText.trim()); setReviewText(''); } }}
                      className="px-3 py-1.5 rounded-lg nx-accent-bg text-xs font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

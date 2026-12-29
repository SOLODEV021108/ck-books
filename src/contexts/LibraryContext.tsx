import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  BookItem, BookmarkItem, CollectionItem, HighlightItem,
  HistoryEntry, LibraryEntry, ListeningProgress, ReadingProgress,
  ReviewItem, ShelfStatus,
} from '../types';
import { FileStore, readJSON, writeJSON } from '../lib/storage';
import { useAuth } from './AuthContext';
import { useSettings } from './SettingsContext';
import { getSupabaseClient } from '../lib/supabase';

interface LibraryCtx {
  library: LibraryEntry[];
  progress: Record<string, ReadingProgress>;
  listening: Record<string, ListeningProgress>;
  highlights: HighlightItem[];
  bookmarks: BookmarkItem[];
  collections: CollectionItem[];
  reviews: ReviewItem[];
  history: HistoryEntry[];
  recentSearches: string[];
  addOrUpdateBook: (book: BookItem, shelf?: ShelfStatus) => void;
  removeBook: (bookId: string) => void;
  toggleFavorite: (book: BookItem) => void;
  setReadingProgress: (p: Omit<ReadingProgress, 'updatedAt'>) => void;
  setListeningProgress: (p: Omit<ListeningProgress, 'updatedAt'>) => void;
  addHighlight: (hl: Omit<HighlightItem, 'id' | 'createdAt'>) => void;
  removeHighlight: (id: string) => void;
  toggleBookmark: (bm: Omit<BookmarkItem, 'id' | 'createdAt'>) => boolean;
  createCollection: (name: string, description: string) => void;
  deleteCollection: (id: string) => void;
  toggleBookInCollection: (collectionId: string, bookId: string) => void;
  saveReview: (bookId: string, rating: number, body: string) => void;
  addHistory: (entry: Omit<HistoryEntry, 'id' | 'recordedAt'>) => void;
  pushRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;
  exportBackup: () => string;
  importBackup: (json: string) => void;
}

const Ctx = createContext<LibraryCtx | null>(null);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { settings } = useSettings();

  const [library, setLibrary] = useState<LibraryEntry[]>(() => readJSON('nexus_lib_v1', []));
  const [progress, setProgress] = useState<Record<string, ReadingProgress>>(() => readJSON('nexus_rprog_v1', {}));
  const [listening, setListening] = useState<Record<string, ListeningProgress>>(() => readJSON('nexus_lprog_v1', {}));
  const [highlights, setHighlights] = useState<HighlightItem[]>(() => readJSON('nexus_hl_v1', []));
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => readJSON('nexus_bm_v1', []));
  const [collections, setCollections] = useState<CollectionItem[]>(() => readJSON('nexus_col_v1', []));
  const [reviews, setReviews] = useState<ReviewItem[]>(() => readJSON('nexus_rev_v1', []));
  const [history, setHistory] = useState<HistoryEntry[]>(() => readJSON('nexus_hist_v1', []));
  const [recentSearches, setRecentSearches] = useState<string[]>(() => readJSON('nexus_searches_v1', []));

  useEffect(() => { writeJSON('nexus_lib_v1', library); }, [library]);
  useEffect(() => { writeJSON('nexus_rprog_v1', progress); }, [progress]);
  useEffect(() => { writeJSON('nexus_lprog_v1', listening); }, [listening]);
  useEffect(() => { writeJSON('nexus_hl_v1', highlights); }, [highlights]);
  useEffect(() => { writeJSON('nexus_bm_v1', bookmarks); }, [bookmarks]);
  useEffect(() => { writeJSON('nexus_col_v1', collections); }, [collections]);
  useEffect(() => { writeJSON('nexus_rev_v1', reviews); }, [reviews]);
  useEffect(() => { writeJSON('nexus_hist_v1', history); }, [history]);
  useEffect(() => { writeJSON('nexus_searches_v1', recentSearches); }, [recentSearches]);

  // Pull cloud library if Supabase user is signed in
  useEffect(() => {
    const client = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);
    if (!client || !user) return;
    client.from('user_library').select('book_id,book_snapshot,shelf,is_favorite,added_at,updated_at').then(({ data }) => {
      if (!data?.length) return;
      setLibrary(
        data.map((r: any) => ({
          book: r.book_snapshot,
          shelf: r.shelf,
          favorite: r.is_favorite,
          addedAt: new Date(r.added_at).getTime(),
          updatedAt: new Date(r.updated_at).getTime(),
        }))
      );
    });
  }, [user, settings.supabaseUrl, settings.supabaseAnonKey]);

  const syncBookToCloud = (entry: LibraryEntry) => {
    const client = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);
    if (!client || !user) return;
    client.from('user_library').upsert({
      user_id: user.id,
      book_id: entry.book.id,
      book_snapshot: entry.book,
      shelf: entry.shelf,
      is_favorite: entry.favorite,
      is_uploaded: entry.book.provider === 'uploaded',
      updated_at: new Date().toISOString(),
    });
  };

  const addOrUpdateBook = (book: BookItem, shelf?: ShelfStatus) => {
    setLibrary((prev) => {
      const idx = prev.findIndex((e) => e.book.id === book.id);
      const now = Date.now();
      let updated: LibraryEntry;
      if (idx >= 0) {
        updated = { ...prev[idx], book: { ...prev[idx].book, ...book }, shelf: shelf || prev[idx].shelf, updatedAt: now };
        const copy = [...prev]; copy[idx] = updated;
        syncBookToCloud(updated);
        return copy;
      }
      updated = { book, shelf: shelf || 'want', favorite: false, addedAt: now, updatedAt: now };
      syncBookToCloud(updated);
      return [updated, ...prev];
    });
  };

  const removeBook = (bookId: string) => {
    setLibrary((prev) => prev.filter((e) => e.book.id !== bookId));
    FileStore.remove(bookId).catch(() => {});
    const client = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);
    if (client && user) client.from('user_library').delete().eq('user_id', user.id).eq('book_id', bookId);
  };

  const toggleFavorite = (book: BookItem) => {
    setLibrary((prev) => {
      const idx = prev.findIndex((e) => e.book.id === book.id);
      const now = Date.now();
      if (idx >= 0) {
        const updated = { ...prev[idx], favorite: !prev[idx].favorite, updatedAt: now };
        const copy = [...prev]; copy[idx] = updated;
        syncBookToCloud(updated);
        return copy;
      }
      const created: LibraryEntry = { book, shelf: 'want', favorite: true, addedAt: now, updatedAt: now };
      syncBookToCloud(created);
      return [created, ...prev];
    });
  };

  const setReadingProgress = (p: Omit<ReadingProgress, 'updatedAt'>) => {
    const full = { ...p, updatedAt: Date.now() };
    setProgress((prev) => ({ ...prev, [p.bookId]: full }));
    const client = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);
    if (client && user) {
      client.from('reading_progress').upsert({
        user_id: user.id,
        book_id: p.bookId,
        chapter_index: p.chapterIdx,
        location: p.location || '',
        percentage: p.pct,
        updated_at: new Date().toISOString(),
      });
    }
  };

  const setListeningProgress = (p: Omit<ListeningProgress, 'updatedAt'>) => {
    const full = { ...p, updatedAt: Date.now() };
    setListening((prev) => ({ ...prev, [p.bookId]: full }));
    const client = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);
    if (client && user) {
      client.from('listening_progress').upsert({
        user_id: user.id,
        book_id: p.bookId,
        chapter_index: p.trackIdx,
        position_seconds: p.positionSec,
        duration_seconds: p.durationSec,
        updated_at: new Date().toISOString(),
      });
    }
  };

  const addHighlight = (hl: Omit<HighlightItem, 'id' | 'createdAt'>) =>
    setHighlights((prev) => [{ ...hl, id: `hl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, createdAt: Date.now() }, ...prev]);

  const removeHighlight = (id: string) => setHighlights((prev) => prev.filter((h) => h.id !== id));

  const toggleBookmark = (bm: Omit<BookmarkItem, 'id' | 'createdAt'>) => {
    let added = true;
    setBookmarks((prev) => {
      const idx = prev.findIndex((x) => x.bookId === bm.bookId && x.chapterIdx === bm.chapterIdx && Math.abs(x.scrollRatio - bm.scrollRatio) < 0.08);
      if (idx >= 0) {
        added = false;
        return prev.filter((_, i) => i !== idx);
      }
      return [{ ...bm, id: `bm_${Date.now()}`, createdAt: Date.now() }, ...prev];
    });
    return added;
  };

  const createCollection = (name: string, description: string) =>
    setCollections((prev) => [{ id: `col_${Date.now()}`, name, description, bookIds: [], createdAt: Date.now() }, ...prev]);

  const deleteCollection = (id: string) => setCollections((prev) => prev.filter((c) => c.id !== id));

  const toggleBookInCollection = (collectionId: string, bookId: string) =>
    setCollections((prev) =>
      prev.map((c) =>
        c.id !== collectionId
          ? c
          : { ...c, bookIds: c.bookIds.includes(bookId) ? c.bookIds.filter((id) => id !== bookId) : [...c.bookIds, bookId] }
      )
    );

  const saveReview = (bookId: string, rating: number, body: string) =>
    setReviews((prev) => {
      const filtered = prev.filter((r) => r.bookId !== bookId);
      return [{ id: `rev_${Date.now()}`, bookId, rating, body, createdAt: Date.now() }, ...filtered];
    });

  const addHistory = (entry: Omit<HistoryEntry, 'id' | 'recordedAt'>) =>
    setHistory((prev) => [{ ...entry, id: `h_${Date.now()}`, recordedAt: Date.now() }, ...prev].slice(0, 120));

  const pushRecentSearch = (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setRecentSearches((prev) => [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 12));
  };

  const clearRecentSearches = () => setRecentSearches([]);

  const exportBackup = () =>
    JSON.stringify({ app: 'CK BOOKS', exportedAt: new Date().toISOString(), library, progress, listening, highlights, bookmarks, collections, reviews, history }, null, 2);

  const importBackup = (json: string) => {
    const d = JSON.parse(json);
    if (Array.isArray(d.library)) setLibrary(d.library);
    if (d.progress) setProgress(d.progress);
    if (d.listening) setListening(d.listening);
    if (Array.isArray(d.highlights)) setHighlights(d.highlights);
    if (Array.isArray(d.bookmarks)) setBookmarks(d.bookmarks);
    if (Array.isArray(d.collections)) setCollections(d.collections);
    if (Array.isArray(d.reviews)) setReviews(d.reviews);
    if (Array.isArray(d.history)) setHistory(d.history);
  };

  return (
    <Ctx.Provider value={{
      library, progress, listening, highlights, bookmarks, collections, reviews, history, recentSearches,
      addOrUpdateBook, removeBook, toggleFavorite, setReadingProgress, setListeningProgress,
      addHighlight, removeHighlight, toggleBookmark, createCollection, deleteCollection,
      toggleBookInCollection, saveReview, addHistory, pushRecentSearch, clearRecentSearches,
      exportBackup, importBackup,
    }}>
      {children}
    </Ctx.Provider>
  );
};

export const useLibrary = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useLibrary must be used inside LibraryProvider');
  return ctx;
};

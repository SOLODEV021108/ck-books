import React, { useState } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import type { BookItem } from './types';
import { SettingsProvider } from './contexts/SettingsContext';
import { AuthProvider } from './contexts/AuthContext';
import { LibraryProvider } from './contexts/LibraryContext';
import { AudioProvider } from './contexts/AudioContext';
import { Layout } from './components/Layout';
import { BookDetailModal } from './components/BookDetailModal';
import { ReaderOverlay } from './components/ReaderOverlay';
import { MiniPlayer } from './components/MiniPlayer';
import { AIAssistantDrawer } from './components/AIAssistantDrawer';
import { HomePage } from './pages/HomePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { NewReleasesPage } from './pages/NewReleasesPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { AudiobooksPage } from './pages/AudiobooksPage';
import { MangaPage } from './pages/MangaPage';
import { LibraryPage } from './pages/LibraryPage';
import { ReadingListsPage } from './pages/ReadingListsPage';
import { StatsPage } from './pages/StatsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminPage } from './pages/AdminPage';

const AppShell: React.FC = () => {
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [readerState, setReaderState] = useState<{ book: BookItem | null; autoTts: boolean }>({ book: null, autoTts: false });
  const [aiState, setAiState] = useState<{ open: boolean; book: BookItem | null; excerpt?: string }>({ open: false, book: null });

  const openReader = (book: BookItem, autoTts = false) => setReaderState({ book, autoTts });
  const openAI = (book: BookItem | null = null, excerpt?: string) => setAiState({ open: true, book, excerpt });

  return (
    <>
      <Layout onOpenAI={() => openAI(selectedBook || readerState.book)} onOpenReader={(b) => openReader(b, false)}>
        <Routes>
          <Route path="/" element={<HomePage onSelectBook={setSelectedBook} onReadBook={(b) => openReader(b, false)} />} />
          <Route path="/discover" element={<DiscoverPage onSelectBook={setSelectedBook} />} />
          <Route path="/new-releases" element={<NewReleasesPage onSelectBook={setSelectedBook} />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/audiobooks" element={<AudiobooksPage onSelectBook={setSelectedBook} />} />
          <Route path="/manga" element={<MangaPage onSelectBook={setSelectedBook} />} />
          <Route path="/library" element={<LibraryPage onSelectBook={setSelectedBook} />} />
          <Route path="/lists" element={<ReadingListsPage onSelectBook={setSelectedBook} />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<HomePage onSelectBook={setSelectedBook} onReadBook={(b) => openReader(b, false)} />} />
        </Routes>
      </Layout>

      <BookDetailModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        onRead={(b, tts) => openReader(b, Boolean(tts))}
        onAskAI={(b) => openAI(b)}
      />

      <ReaderOverlay
        book={readerState.book}
        autoTts={readerState.autoTts}
        onClose={() => setReaderState({ book: null, autoTts: false })}
        onAskAI={(b, ex) => openAI(b, ex)}
      />

      <AIAssistantDrawer
        open={aiState.open}
        book={aiState.book}
        excerpt={aiState.excerpt}
        onClose={() => setAiState((s) => ({ ...s, open: false }))}
      />

      <MiniPlayer />
    </>
  );
};

export default function App() {
  return (
    <HashRouter>
      <SettingsProvider>
        <AuthProvider>
          <LibraryProvider>
            <AudioProvider>
              <AppShell />
            </AudioProvider>
          </LibraryProvider>
        </AuthProvider>
      </SettingsProvider>
    </HashRouter>
  );
}

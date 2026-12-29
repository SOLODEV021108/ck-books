import React, { useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home, Compass, Sparkles, Grid, Headphones, BookImage,
  Library, ListChecks, BarChart3, User, Settings, ShieldCheck,
  Search, Sun, Moon, Upload, Menu, X, Bot,
} from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { useLibrary } from '../contexts/LibraryContext';
import { useAudio } from '../contexts/AudioContext';
import { FileStore } from '../lib/storage';
import { suggestAppleBooks } from '../lib/providers/appleBooks';
import type { BookItem } from '../types';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/new-releases', label: 'New Releases', icon: Sparkles },
  { to: '/categories', label: 'Categories', icon: Grid },
  { to: '/audiobooks', label: 'Audiobooks', icon: Headphones },
  { to: '/manga', label: 'Manga & Comics', icon: BookImage },
  { to: '/library', label: 'My Library', icon: Library },
  { to: '/lists', label: 'Reading Lists', icon: ListChecks },
  { to: '/stats', label: 'Statistics', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/admin', label: 'Admin', icon: ShieldCheck },
];

interface Props {
  children: React.ReactNode;
  onOpenAI: () => void;
  onOpenReader: (book: BookItem) => void;
}

export const Layout: React.FC<Props> = ({ children, onOpenAI, onOpenReader }) => {
  const { settings, toggleTheme } = useSettings();
  const { library, recentSearches, pushRecentSearch, addOrUpdateBook } = useLibrary();
  const { book: activeAudio } = useAudio();
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [liveHits, setLiveHits] = useState<BookItem[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const debounceRef = useRef<number | null>(null);

  const onSearchChange = (val: string) => {
    setSearchText(val);
    setShowSuggest(true);
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    if (val.trim().length < 2) {
      setLiveHits([]);
      return;
    }
    debounceRef.current = window.setTimeout(async () => {
      const hits = await suggestAppleBooks(val, 6);
      setLiveHits(hits);
    }, 260);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) return;
    pushRecentSearch(q);
    setShowSuggest(false);
    navigate(`/discover?q=${encodeURIComponent(q)}`);
  };

  const handleFileUpload = async (file?: File) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['epub', 'pdf', 'txt'].includes(ext)) {
      alert('Supported formats: .epub, .pdf, .txt');
      return;
    }
    if (file.size > 40 * 1024 * 1024) {
      alert('Max local upload size is 40 MB.');
      return;
    }
    const id = `uploaded:${Date.now()}`;
    await FileStore.put(id, file);
    const book: BookItem = {
      id,
      title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
      authors: ['Personal Upload'],
      categories: ['Uploaded'],
      description: `Private local ${ext.toUpperCase()} file (${(file.size / 1024 / 1024).toFixed(2)} MB) stored in browser IndexedDB.`,
      mediaType: 'ebook',
      provider: 'uploaded',
      accessStatus: 'Read Free',
      localFormat: ext as 'epub' | 'pdf' | 'txt',
      localSizeBytes: file.size,
    };
    addOrUpdateBook(book, 'reading');
    onOpenReader(book);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="p-4 flex items-center gap-2.5 border-b border-white/10">
        <img src="./icon.svg" alt="CK BOOKS" className="w-8 h-8 rounded-lg" />
        <div>
          <span className="font-extrabold tracking-tight text-base">CK <span className="text-emerald-400">BOOKS</span></span>
          <p className="text-[10px] nx-muted -mt-0.5 uppercase tracking-wider">Open Digital Library</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                isActive ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 'nx-muted hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{label}</span>
            {to === '/library' && library.length > 0 && (
              <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-full bg-white/10">{library.length}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2">
        <button
          onClick={() => fileRef.current?.click()}
          className="w-full py-2 px-3 rounded-xl nx-accent-bg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" /> Upload EPUB / PDF / TXT
        </button>
        <input ref={fileRef} type="file" accept=".epub,.pdf,.txt" hidden onChange={(e) => { handleFileUpload(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen flex ${activeAudio ? 'pb-24' : ''}`}>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r nx-surface sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[82vw] h-full border-r nx-surface z-10">
            <button onClick={() => setMobileOpen(false)} className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-white/10">
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b nx-surface backdrop-blur-xl px-4 lg:px-6 py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-lg border nx-surface-2">
              <Menu className="w-4 h-4" />
            </button>

            <form onSubmit={handleSearch} className="relative flex-1 max-w-xl">
              <Search className="w-4 h-4 nx-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchText}
                onFocus={() => setShowSuggest(true)}
                onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search any real book, author, ISBN-13…"
                className="w-full pl-9 pr-4 py-2 rounded-xl border nx-surface-2 text-sm outline-none focus:border-emerald-500"
              />
              {showSuggest && (liveHits.length > 0 || recentSearches.length > 0) && (
                <div className="absolute top-full left-0 right-0 mt-1.5 rounded-xl border nx-surface shadow-2xl p-2 z-40 max-h-96 overflow-y-auto">
                  {liveHits.length > 0 && (
                    <>
                      <p className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold px-2 py-1">Matching Real Books</p>
                      {liveHits.map((b) => (
                        <button
                          type="button"
                          key={b.id}
                          onMouseDown={() => {
                            setShowSuggest(false);
                            setSearchText(b.title);
                            pushRecentSearch(b.title);
                            navigate(`/discover?q=${encodeURIComponent(b.title)}`);
                          }}
                          className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-white/10 cursor-pointer flex items-center gap-2.5"
                        >
                          <div className="w-8 h-11 rounded bg-slate-800 overflow-hidden shrink-0">
                            {b.cover && <img src={b.cover} alt="" className="w-full h-full object-cover" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold truncate">{b.title}</p>
                            <p className="text-[11px] nx-muted truncate">{b.authors.join(', ')} {b.publishedYear ? `• ${b.publishedYear}` : ''}</p>
                          </div>
                        </button>
                      ))}
                    </>
                  )}
                  {recentSearches.length > 0 && liveHits.length === 0 && (
                    <>
                      <p className="text-[10px] uppercase tracking-wider nx-muted px-2 py-1">Recent Searches</p>
                      {recentSearches.slice(0, 6).map((s) => (
                        <button
                          type="button"
                          key={s}
                          onMouseDown={() => { setSearchText(s); pushRecentSearch(s); navigate(`/discover?q=${encodeURIComponent(s)}`); }}
                          className="w-full text-left px-2.5 py-1.5 text-xs rounded-lg hover:bg-white/10 cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </form>

            <div className="ml-auto flex items-center gap-2">
              <button onClick={onOpenAI} className="px-3 py-2 rounded-xl border nx-surface-2 hover:border-emerald-500 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                <Bot className="w-4 h-4 text-emerald-400" /> <span className="hidden sm:inline">AI Assistant</span>
              </button>
              <button onClick={toggleTheme} className="p-2 rounded-xl border nx-surface-2 hover:border-emerald-500 cursor-pointer" title="Toggle theme">
                {settings.appTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

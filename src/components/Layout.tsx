import React, { useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Search, Sun, Moon, Upload, Menu, X, Bot, Shield, UserCheck, Eye,
} from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { useLibrary } from '../contexts/LibraryContext';
import { useAuth } from '../contexts/AuthContext';
import { useAudio } from '../contexts/AudioContext';
import { FileStore } from '../lib/storage';
import { suggestAppleBooks } from '../lib/providers/appleBooks';
import type { BookItem } from '../types';

const BASE_NAV = [
  { to: '/', label: 'Home' },
  { to: '/discover', label: 'Explore' },
  { to: '/new-releases', label: 'New' },
  { to: '/categories', label: 'Genres' },
  { to: '/audiobooks', label: 'Audio' },
  { to: '/manga', label: 'Manga' },
  { to: '/library', label: 'Library' },
];

interface Props {
  children: React.ReactNode;
  onOpenAI: () => void;
  onOpenReader: (book: BookItem) => void;
}

export const Layout: React.FC<Props> = ({ children, onOpenAI, onOpenReader }) => {
  const { settings, toggleTheme } = useSettings();
  const { library, recentSearches, pushRecentSearch, addOrUpdateBook } = useLibrary();
  const { isAdmin, user } = useAuth();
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
      setLiveHits(await suggestAppleBooks(val, 6));
    }, 240);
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

  const navItems = isAdmin
    ? [...BASE_NAV, { to: '/settings', label: 'Keys' }, { to: '/admin', label: 'Admin' }]
    : [...BASE_NAV, { to: '/lists', label: 'Lists' }, { to: '/stats', label: 'Stats' }];

  return (
    <div className={`min-h-screen flex flex-col ${activeAudio ? 'pb-24' : ''}`}>
      {/* Apple TV+ Floating Frosted-Glass Top Navigation Bar */}
      <header className="sticky top-0 z-40 atv-glass border-b">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 h-14 flex items-center gap-4">
          <button onClick={() => setMobileOpen((v) => !v)} className="lg:hidden p-1.5 rounded-full hover:bg-white/10">
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Brand */}
          <NavLink to="/" className="flex items-center gap-2 shrink-0 group">
            <img src="./icon.svg" alt="CK BOOKS" className="w-7 h-7 rounded-lg" />
            <span className="font-semibold tracking-tight text-[16px]">
              CK <span className="opacity-70 font-normal">Books</span>
            </span>
          </NavLink>

          {/* Centered Apple TV+ Pill Navigation */}
          <nav className="hidden lg:flex items-center gap-1 mx-auto px-1.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08]">
            {navItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `px-3.5 py-1 rounded-full text-[13px] font-medium transition-all ${
                    isActive
                      ? 'bg-white text-black shadow-sm'
                      : 'nx-muted hover:text-white'
                  }`
                }
              >
                {label}
                {to === '/library' && library.length > 0 && (
                  <span className="ml-1 opacity-60 text-[11px]">{library.length}</span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 ml-auto lg:ml-0">
            <form onSubmit={handleSearch} className="relative hidden sm:block w-52 xl:w-64">
              <Search className="w-3.5 h-3.5 nx-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchText}
                onFocus={() => setShowSuggest(true)}
                onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search any book…"
                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-white/[0.07] border border-white/10 text-[13px] outline-none focus:border-white/40 transition-colors"
              />
              {showSuggest && (liveHits.length > 0 || recentSearches.length > 0) && (
                <div className="absolute top-full right-0 w-80 mt-2 rounded-2xl border atv-glass shadow-2xl p-2 z-50 max-h-96 overflow-y-auto">
                  {liveHits.length > 0 ? (
                    <>
                      <p className="text-[10px] uppercase tracking-wider nx-muted font-semibold px-2.5 py-1">Matching Books</p>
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
                          className="w-full text-left px-2 py-1.5 rounded-xl hover:bg-white/10 cursor-pointer flex items-center gap-2.5"
                        >
                          <div className="w-8 h-11 rounded-md bg-white/10 overflow-hidden shrink-0">
                            {b.cover && <img src={b.cover} alt="" className="w-full h-full object-cover" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold truncate">{b.title}</p>
                            <p className="text-[11px] nx-muted truncate">{b.authors.join(', ')} {b.publishedYear ? `• ${b.publishedYear}` : ''}</p>
                          </div>
                        </button>
                      ))}
                    </>
                  ) : (
                    <>
                      <p className="text-[10px] uppercase tracking-wider nx-muted px-2.5 py-1">Recent</p>
                      {recentSearches.slice(0, 5).map((s) => (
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

            <button
              onClick={() => fileRef.current?.click()}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.07] border border-white/10 text-xs font-medium hover:bg-white/15 cursor-pointer"
              title="Upload local EPUB, PDF, or TXT"
            >
              <Upload className="w-3.5 h-3.5" /> Import
            </button>
            <input ref={fileRef} type="file" accept=".epub,.pdf,.txt" hidden onChange={(e) => { handleFileUpload(e.target.files?.[0]); e.target.value = ''; }} />

            <button
              onClick={onOpenAI}
              className="p-2 rounded-full bg-white/[0.07] border border-white/10 hover:bg-white/15 cursor-pointer"
              title="Gemini / AI Book Assistant"
            >
              <Bot className="w-4 h-4" />
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-full bg-white/[0.07] border border-white/10 hover:bg-white/15 cursor-pointer"
              title="Toggle appearance"
            >
              {settings.appTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <NavLink
              to="/profile"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                isAdmin
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : 'bg-white/[0.07] border-white/15 hover:bg-white/15'
              }`}
              title="Sign in with Google or Admin account"
            >
              {isAdmin ? (
                <><Shield className="w-3.5 h-3.5" /> Admin</>
              ) : user ? (
                <><UserCheck className="w-3.5 h-3.5" /> <span className="max-w-[90px] truncate">{user.user_metadata?.full_name || 'Account'}</span></>
              ) : (
                <><Eye className="w-3.5 h-3.5" /> Sign In</>
              )}
            </NavLink>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-white/10 px-4 py-3 space-y-2 atv-glass">
            <form onSubmit={handleSearch} className="sm:hidden flex gap-2 mb-2">
              <input
                value={searchText}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search any book…"
                className="flex-1 px-3 py-2 rounded-full bg-white/10 border border-white/15 text-sm outline-none"
              />
              <button className="px-4 py-2 rounded-full bg-white text-black text-xs font-semibold">Go</button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {navItems.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-full text-xs font-medium ${isActive ? 'bg-white text-black' : 'bg-white/10'}`
                  }
                >
                  {label}
                </NavLink>
              ))}
              <NavLink to="/profile" onClick={() => setMobileOpen(false)} className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/10 inline-flex items-center gap-1">
                <UserCheck className="w-3 h-3" /> Account
              </NavLink>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 lg:px-8 py-6">
        {children}
      </main>
    </div>
  );
};

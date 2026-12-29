export type AccessStatus =
  | 'Read Free'
  | 'Download Free'
  | 'Read Online'
  | 'Borrow'
  | 'Preview Available'
  | 'Purchase Required'
  | 'Subscription Required'
  | 'Audiobook Available'
  | 'Metadata Only';

export type ProviderId =
  | 'applebooks'
  | 'openlibrary'
  | 'archive'
  | 'librivox'
  | 'gutendex'
  | 'openalex'
  | 'crossref'
  | 'standardebooks'
  | 'mangadex'
  | 'google'
  | 'uploaded'
  | 'sample';

export type ShelfStatus = 'want' | 'reading' | 'completed' | 'abandoned';

export interface BookEdition {
  label: string;
  isbn?: string;
  year?: number;
  publisher?: string;
  provider: ProviderId;
  accessStatus: AccessStatus;
  accessUrl: string;
}

export interface BookChapter {
  title: string;
  paragraphs: string[];
  externalUrl?: string;
}

export interface AudioTrack {
  index: number;
  title: string;
  url: string;
  length?: string;
}

export interface BookItem {
  id: string;
  title: string;
  subtitle?: string;
  authors: string[];
  publisher?: string;
  publishedDate?: string; // ISO YYYY-MM-DD or YYYY
  publishedYear?: number;
  isbn10?: string;
  isbn13?: string;
  language?: string;
  pageCount?: number;
  categories: string[];
  description?: string;
  cover?: string;
  mediaType: 'ebook' | 'audiobook' | 'manga';
  provider: ProviderId;
  providers?: ProviderId[];
  accessStatus: AccessStatus;
  accessUrl?: string;
  archiveId?: string;
  iaIds?: string[];
  gutenbergId?: number;
  formats?: Record<string, string>;
  rating?: number;
  ratingsCount?: number;
  downloads?: number;
  series?: string;
  isHumanNarrated?: boolean;
  localFormat?: 'epub' | 'pdf' | 'txt';
  localSizeBytes?: number;
  sampleChapters?: BookChapter[];
  editions?: BookEdition[];
}

export interface LibraryEntry {
  book: BookItem;
  shelf: ShelfStatus;
  favorite: boolean;
  addedAt: number;
  updatedAt: number;
}

export interface ReadingProgress {
  bookId: string;
  chapterIdx: number;
  location?: string; // EPUB CFI or PDF page
  scrollRatio: number;
  pct: number;
  updatedAt: number;
}

export interface ListeningProgress {
  bookId: string;
  trackIdx: number;
  positionSec: number;
  durationSec: number;
  updatedAt: number;
}

export interface HighlightItem {
  id: string;
  bookId: string;
  bookTitle: string;
  chapterIdx: number;
  text: string;
  color: 'yellow' | 'green' | 'blue' | 'pink';
  note?: string;
  createdAt: number;
}

export interface BookmarkItem {
  id: string;
  bookId: string;
  chapterIdx: number;
  scrollRatio: number;
  location?: string;
  label: string;
  createdAt: number;
}

export interface CollectionItem {
  id: string;
  name: string;
  description: string;
  bookIds: string[];
  createdAt: number;
}

export interface ReviewItem {
  id: string;
  bookId: string;
  rating: number;
  body: string;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  bookId: string;
  title: string;
  type: 'read' | 'listen';
  minutes: number;
  recordedAt: number;
}

export interface ProviderHealth {
  id: ProviderId;
  name: string;
  status: 'online' | 'degraded' | 'offline' | 'needs_key' | 'unknown';
  latencyMs?: number;
  message?: string;
  checkedAt?: number;
}

export interface SearchFilters {
  query: string;
  category?: string;
  language?: string;
  yearFrom?: string;
  accessFilter?: AccessStatus | '';
  mediaType?: '' | 'ebook' | 'audiobook' | 'manga';
  sort?: 'relevance' | 'latest' | 'oldest' | 'popular' | 'rating' | 'reviews';
  page?: number;
}

export interface ReaderSettings {
  theme: 'light' | 'sepia' | 'dark' | 'slate' | 'custom';
  customBg: string;
  customText: string;
  font: 'lora' | 'merriweather' | 'inter' | 'mono';
  fontSize: number;
  lineHeight: number;
  marginPx: number;
  maxWidth: number;
}

export interface AppSettings {
  appTheme: 'dark' | 'light';
  enabledProviders: ProviderId[];
  googleBooksKey: string;
  nytBooksKey: string;
  isbndbKey: string;
  corsProxyUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  aiProvider: 'gemini' | 'nvidia' | 'openai' | 'ollama';
  aiApiKey: string;
  aiModel: string;
  aiProxyUrl: string;
  ollamaUrl: string;
  reader: ReaderSettings;
}

import type { BookItem } from '../../types';

// Official New York Times Books API (requires free API key from developer.nytimes.com)
export async function fetchNYTBestsellers(apiKey: string, list = 'combined-print-and-e-book-fiction'): Promise<BookItem[]> {
  const key = apiKey.trim();
  if (!key) throw new Error('Add your free NYT Books API key in Settings.');
  const res = await fetch(`https://api.nytimes.com/svc/books/v3/lists/current/${encodeURIComponent(list)}.json?api-key=${encodeURIComponent(key)}`);
  if (!res.ok) throw new Error(`NYT Books API HTTP ${res.status}`);
  const data = await res.json();
  const books: any[] = data.results?.books || [];
  return books.map((b: any): BookItem => ({
    id: `nyt:${b.primary_isbn13 || b.title}`,
    title: b.title || 'Untitled',
    authors: [b.author || 'Unknown Author'],
    publisher: b.publisher,
    isbn10: b.primary_isbn10,
    isbn13: b.primary_isbn13,
    publishedDate: data.results?.bestsellers_date,
    publishedYear: data.results?.bestsellers_date ? Number(String(data.results.bestsellers_date).slice(0, 4)) : 2026,
    categories: ['Bestseller', list.includes('nonfiction') ? 'Nonfiction' : 'Fiction'],
    description: `${b.description || ''} (Rank #${b.rank} on NYT Bestsellers • ${b.weeks_on_list || 1} week(s) on list)`.trim(),
    cover: b.book_image || undefined,
    mediaType: 'ebook',
    provider: 'google',
    providers: ['google'],
    accessStatus: 'Purchase Required',
    accessUrl: b.amazon_product_url || `https://bookshop.org/search?keywords=${encodeURIComponent(b.primary_isbn13 || b.title)}`,
  }));
}

export interface LegalLink {
  label: string;
  category: 'borrow' | 'buy' | 'free';
  url: string;
  note: string;
}

// Builds accurate, official authorized retailer, library & free-access links for any book
export function buildLegalAccessLinks(book: BookItem): LegalLink[] {
  const q = encodeURIComponent(`${book.title} ${book.authors[0] || ''}`.trim());
  const isbn = (book.isbn13 || book.isbn10 || '').replace(/[^0-9X]/gi, '');
  const idOrQ = isbn ? encodeURIComponent(isbn) : q;

  const links: LegalLink[] = [];

  // Free public-domain options (only when genuinely available)
  if (book.formats?.['application/epub+zip']) {
    links.push({ label: 'Project Gutenberg (EPUB)', category: 'free', url: book.formats['application/epub+zip'], note: 'Direct free EPUB' });
  }
  if (book.archiveId || book.iaIds?.[0]) {
    const aid = book.archiveId || book.iaIds![0];
    links.push({ label: 'Internet Archive', category: 'free', url: `https://archive.org/details/${encodeURIComponent(aid)}`, note: 'Free read / download' });
  }
  if (book.provider === 'standardebooks' && book.accessUrl) {
    links.push({ label: 'Standard Ebooks', category: 'free', url: book.accessUrl, note: 'Typeset free EPUB/AZW3' });
  }

  // Library / Borrow options
  links.push({ label: 'WorldCat Libraries', category: 'borrow', url: isbn ? `https://search.worldcat.org/search?q=bn%3A${idOrQ}` : `https://search.worldcat.org/search?q=${q}`, note: 'Find nearby library' });
  links.push({ label: 'Libby / OverDrive', category: 'borrow', url: `https://www.overdrive.com/search?q=${q}`, note: 'Borrow with library card' });
  links.push({ label: 'Open Library', category: 'borrow', url: book.provider === 'openlibrary' && book.accessUrl ? book.accessUrl : `https://openlibrary.org/search?q=${idOrQ}`, note: 'Controlled Digital Lending' });

  // Authorized Purchase / Retail / Preview options
  links.push({ label: 'Amazon Kindle', category: 'buy', url: `https://www.amazon.com/s?k=${idOrQ}&i=digital-text`, note: 'Buy eBook / print' });
  links.push({ label: 'Google Play Books', category: 'buy', url: `https://play.google.com/store/search?q=${idOrQ}&c=books`, note: 'Buy or preview' });
  links.push({ label: 'Bookshop.org', category: 'buy', url: `https://bookshop.org/search?keywords=${idOrQ}`, note: 'Support indie bookstores' });
  links.push({ label: 'Kobo', category: 'buy', url: `https://www.kobo.com/search?query=${idOrQ}`, note: 'eBook & audiobook' });
  links.push({ label: 'Barnes & Noble', category: 'buy', url: `https://www.barnesandnoble.com/s/${idOrQ}`, note: 'Print / Nook eBook' });
  links.push({ label: 'Audible', category: 'buy', url: `https://www.audible.com/search?keywords=${q}`, note: 'Licensed audiobook' });

  return links;
}

import type { BookItem } from '../../types';

// Standard Ebooks legal catalogue links (zero fabricated files; links directly to official editions)
const CURATED_STANDARD_EBOOKS: BookItem[] = [
  {
    id: 'standardebooks:jane-austen/pride-and-prejudice',
    title: 'Pride and Prejudice',
    authors: ['Jane Austen'],
    publishedYear: 1813,
    publishedDate: '1813-01-28',
    language: 'en',
    categories: ['Fiction', 'Romance', 'Historical Fiction'],
    description: 'Beautifully typeset Standard Ebooks public-domain edition. Free legal EPUB, Kindle (AZW3), and Kobo downloads.',
    cover: 'https://covers.openlibrary.org/b/isbn/9780141439518-M.jpg',
    mediaType: 'ebook',
    provider: 'standardebooks',
    providers: ['standardebooks'],
    accessStatus: 'Download Free',
    accessUrl: 'https://standardebooks.org/ebooks/jane-austen/pride-and-prejudice',
    rating: 4.6,
  },
  {
    id: 'standardebooks:mary-shelley/frankenstein',
    title: 'Frankenstein',
    authors: ['Mary Shelley'],
    publishedYear: 1818,
    publishedDate: '1818-01-01',
    language: 'en',
    categories: ['Horror', 'Science Fiction', 'Fiction'],
    description: 'Carefully proofread Standard Ebooks edition with modern typography and zero ads.',
    cover: 'https://covers.openlibrary.org/b/isbn/9780486282114-M.jpg',
    mediaType: 'ebook',
    provider: 'standardebooks',
    providers: ['standardebooks'],
    accessStatus: 'Download Free',
    accessUrl: 'https://standardebooks.org/ebooks/mary-shelley/frankenstein',
    rating: 4.4,
  },
  {
    id: 'standardebooks:marcus-aurelius/meditations',
    title: 'Meditations',
    authors: ['Marcus Aurelius'],
    publishedYear: 180,
    language: 'en',
    categories: ['Philosophy', 'History', 'Nonfiction'],
    description: 'Stoic classic in a clean Standard Ebooks public-domain edition ready for Kindle & EPUB readers.',
    cover: 'https://covers.openlibrary.org/b/isbn/9780812968255-M.jpg',
    mediaType: 'ebook',
    provider: 'standardebooks',
    providers: ['standardebooks'],
    accessStatus: 'Download Free',
    accessUrl: 'https://standardebooks.org/ebooks/marcus-aurelius/meditations/george-long',
    rating: 4.7,
  },
];

export async function searchStandardEbooks(query: string): Promise<BookItem[]> {
  const q = query.trim().toLowerCase();
  if (!q) return CURATED_STANDARD_EBOOKS;
  return CURATED_STANDARD_EBOOKS.filter(
    (b) =>
      b.title.toLowerCase().includes(q) ||
      b.authors.some((a) => a.toLowerCase().includes(q)) ||
      b.categories.some((c) => c.toLowerCase().includes(q))
  );
}

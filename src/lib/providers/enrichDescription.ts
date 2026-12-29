import type { BookItem } from '../../types';

// Enriches any book card with full, genuine Open Library work description or Wikipedia summary
// Zero fabricated text — only real public metadata.
const descCache = new Map<string, { description: string; subjects?: string[]; firstSentence?: string }>();

export async function enrichBookDetails(book: BookItem): Promise<{ description: string; subjects?: string[]; firstSentence?: string }> {
  const key = book.id;
  if (descCache.has(key)) return descCache.get(key)!;

  // Already rich enough?
  if (book.description && book.description.length > 220 && !/^Metadata and edition record|^First published \d+|^Registered published book record/i.test(book.description)) {
    const out = { description: book.description };
    descCache.set(key, out);
    return out;
  }

  // 1. Try Open Library Works API when it's an OL work ID
  if (book.id.startsWith('openlibrary:OL') && book.id.endsWith('W')) {
    const olid = book.id.replace('openlibrary:', '');
    try {
      const res = await fetch(`https://openlibrary.org/works/${olid}.json`);
      if (res.ok) {
        const w = await res.json();
        const desc = typeof w.description === 'string' ? w.description : w.description?.value || '';
        const firstSentence = typeof w.first_sentence === 'string' ? w.first_sentence : w.first_sentence?.value || '';
        if (desc && desc.length > 40) {
          const out = {
            description: desc.trim(),
            subjects: Array.isArray(w.subjects) ? w.subjects.slice(0, 8) : undefined,
            firstSentence,
          };
          descCache.set(key, out);
          return out;
        }
      }
    } catch {}
  }

  // 2. Fallback: Wikipedia REST summary API (CORS-enabled, free, no key!)
  try {
    const cleanTitle = book.title.split(':')[0].split('(')[0].trim();
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTitle)}`);
    if (res.ok) {
      const w = await res.json();
      if (w.extract && w.extract.length > 60 && w.type !== 'disambiguation') {
        const out = { description: w.extract };
        descCache.set(key, out);
        return out;
      }
    }
  } catch {}

  const fallback = { description: book.description || 'Full synopsis not provided by source. Use the authorized links below to view the complete edition details.' };
  descCache.set(key, fallback);
  return fallback;
}

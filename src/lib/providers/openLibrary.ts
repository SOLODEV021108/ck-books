import type { BookItem, SearchFilters, AccessStatus } from '../../types';

async function fetchJson(url: string, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Open Library HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export async function searchOpenLibrary(filters: SearchFilters, limit = 20): Promise<BookItem[]> {
  const qParts: string[] = [];
  if (filters.query) qParts.push(filters.query);
  if (filters.category) qParts.push(`subject:"${filters.category}"`);
  if (filters.yearFrom) qParts.push(`first_publish_year:[${filters.yearFrom} TO 2027]`);
  if (filters.language) qParts.push(`language:${filters.language}`);
  const q = qParts.length ? qParts.join(' ') : 'fiction';

  const params = new URLSearchParams({
    q,
    page: String(filters.page || 1),
    limit: String(limit),
    fields: 'key,title,subtitle,author_name,first_publish_year,publish_year,publish_date,publisher,isbn,cover_i,subject,ebook_access,ia,language,number_of_pages_median,ratings_average,ratings_count,edition_count',
  });
  if (filters.sort === 'latest') params.set('sort', 'new');
  else if (filters.sort === 'oldest') params.set('sort', 'old');
  else if (filters.sort === 'rating') params.set('sort', 'rating');
  else if (filters.sort === 'popular') params.set('sort', 'readinglog');

  const spamRe = /\b(referral|promo|coupon|discount|voucher|airdrop|bonus)\s*code\b|downloadmore|\bbybit\b|\bzomro\b|\btemu\b|\bsheen\b|\bwhatsapp\b|\bigaming\b/i;
  const data = await fetchJson(`https://openlibrary.org/search.json?${params.toString()}`);
  return (data.docs || [])
    .filter((d: any) => d.title && d.title.length >= 3 && !spamRe.test(String(d.title)) && (d.author_name?.length > 0))
    .map((d: any): BookItem => {
    const isbns: string[] = d.isbn || [];
    const isbn13 = isbns.find((i) => i.replace(/-/g, '').length === 13);
    const isbn10 = isbns.find((i) => i.replace(/-/g, '').length === 10);
    let accessStatus: AccessStatus = 'Metadata Only';
    if (d.ebook_access === 'public') accessStatus = 'Read Free';
    else if (d.ebook_access === 'borrowable') accessStatus = 'Borrow';
    else if (d.ebook_access === 'printdisabled') accessStatus = 'Preview Available';

    const year = d.first_publish_year || (Array.isArray(d.publish_year) ? Math.max(...d.publish_year) : undefined);
    const rawDate = Array.isArray(d.publish_date) ? d.publish_date[0] : undefined;
    const isManga = (d.subject || []).some((s: string) => /manga|manhwa|comic|graphic novel/i.test(s));

    return {
      id: `openlibrary:${(d.key || '').replace('/works/', '')}`,
      title: d.title || 'Untitled',
      subtitle: d.subtitle,
      authors: (d.author_name || []).slice(0, 3),
      publisher: Array.isArray(d.publisher) ? d.publisher[0] : undefined,
      publishedYear: year,
      publishedDate: rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : year ? `${year}-01-01` : undefined,
      isbn10,
      isbn13,
      language: Array.isArray(d.language) ? d.language[0] : 'en',
      pageCount: d.number_of_pages_median,
      categories: (d.subject || []).slice(0, 4),
      description: `${d.edition_count ? `${d.edition_count} known edition(s). ` : ''}${year ? `First published ${year}. ` : ''}${accessStatus === 'Read Free' ? 'Free public-domain full text available via Internet Archive.' : accessStatus === 'Borrow' ? 'Legally borrowable via Open Library Controlled Digital Lending.' : 'Metadata and edition record from Open Library.'}`,
      cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : isbn13 ? `https://covers.openlibrary.org/b/isbn/${isbn13}-M.jpg` : undefined,
      mediaType: isManga ? 'manga' : 'ebook',
      provider: 'openlibrary',
      providers: ['openlibrary'],
      accessStatus,
      accessUrl: `https://openlibrary.org${d.key}`,
      iaIds: d.ia || [],
      rating: d.ratings_average ? Number(Number(d.ratings_average).toFixed(2)) : undefined,
      ratingsCount: d.ratings_count || 0,
    };
  });
}

export async function pingOpenLibrary(): Promise<number> {
  const t0 = performance.now();
  await fetchJson('https://openlibrary.org/search.json?q=dune&limit=1', 8000);
  return Math.round(performance.now() - t0);
}

// Instant exact edition lookup when a user enters an ISBN-10 or ISBN-13
export async function lookupOpenLibraryByISBN(rawIsbn: string): Promise<BookItem | null> {
  const clean = rawIsbn.replace(/[^0-9X]/gi, '');
  if (clean.length !== 10 && clean.length !== 13) return null;
  try {
    const ed = await fetchJson(`https://openlibrary.org/isbn/${clean}.json`, 9000);
    return {
      id: `openlibrary:isbn:${clean}`,
      title: ed.title || `ISBN ${clean}`,
      subtitle: ed.subtitle,
      authors: (ed.by_statement ? [String(ed.by_statement)] : ['See Open Library record']).slice(0, 2),
      publisher: Array.isArray(ed.publishers) ? ed.publishers[0] : undefined,
      publishedDate: ed.publish_date,
      publishedYear: ed.publish_date ? Number(String(ed.publish_date).match(/\d{4}/)?.[0]) || undefined : undefined,
      isbn13: clean.length === 13 ? clean : ed.isbn_13?.[0],
      isbn10: clean.length === 10 ? clean : ed.isbn_10?.[0],
      pageCount: ed.number_of_pages,
      categories: (ed.subjects || []).slice(0, 4),
      description: typeof ed.description === 'string' ? ed.description : ed.description?.value || `Exact ISBN edition record (${clean}) from Open Library.`,
      cover: `https://covers.openlibrary.org/b/isbn/${clean}-M.jpg`,
      mediaType: 'ebook',
      provider: 'openlibrary',
      providers: ['openlibrary'],
      accessStatus: 'Borrow',
      accessUrl: `https://openlibrary.org/isbn/${clean}`,
    };
  } catch {
    return null;
  }
}

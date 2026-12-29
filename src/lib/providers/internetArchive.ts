import type { BookItem, AudioTrack, BookChapter, SearchFilters } from '../../types';

async function fetchJson(url: string, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Internet Archive HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export async function searchArchiveBooks(filters: SearchFilters, rows = 16): Promise<BookItem[]> {
  const qParts = ['mediatype:texts', '-title:thumbs'];
  if (filters.query) qParts.push(`(${filters.query})`);
  if (filters.category) qParts.push(`subject:"${filters.category}"`);
  if (filters.yearFrom) qParts.push(`year:[${filters.yearFrom} TO 2027]`);

  const params = new URLSearchParams({
    q: qParts.join(' AND '),
    sort: filters.sort === 'latest' ? 'date desc' : 'downloads desc',
    rows: String(rows),
    page: String(filters.page || 1),
    output: 'json',
  });
  ['identifier', 'title', 'creator', 'year', 'date', 'downloads', 'subject', 'description', 'publisher'].forEach((f) =>
    params.append('fl[]', f)
  );

  const spamRe = /\b(referral|promo|coupon|discount)\s*code\b|downloadmore|^[0-9]{1,4}$|^tv$/i;
  const data = await fetchJson(`https://archive.org/advancedsearch.php?${params.toString()}`);
  const docs = (data.response?.docs || []).filter((d: any) => {
    const t = String(Array.isArray(d.title) ? d.title[0] : d.title || d.identifier || '').trim();
    return t.length >= 4 && !spamRe.test(t);
  });
  return docs.map((d: any): BookItem => {
    const title = Array.isArray(d.title) ? d.title[0] : d.title || d.identifier;
    const rawDesc = Array.isArray(d.description) ? d.description[0] : d.description || '';
    const desc = String(rawDesc).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 420);
    const subj = Array.isArray(d.subject) ? d.subject.slice(0, 4) : d.subject ? [String(d.subject)] : [];
    const yr = Number(d.year) || (d.date ? Number(String(d.date).slice(0, 4)) : undefined);
    const isManga = subj.some((s: string) => /comic|manga|graphic novel/i.test(s));

    return {
      id: `archive:${d.identifier}`,
      title,
      authors: Array.isArray(d.creator) ? d.creator.slice(0, 2) : d.creator ? [String(d.creator)] : ['Unknown Author'],
      publisher: Array.isArray(d.publisher) ? d.publisher[0] : d.publisher,
      publishedYear: yr,
      publishedDate: d.date ? String(d.date).slice(0, 10) : yr ? `${yr}-01-01` : undefined,
      categories: subj,
      description: desc || 'Digital text hosted on Internet Archive.',
      cover: `https://archive.org/services/img/${d.identifier}`,
      mediaType: isManga ? 'manga' : 'ebook',
      provider: 'archive',
      providers: ['archive'],
      accessStatus: 'Read Free',
      accessUrl: `https://archive.org/details/${d.identifier}`,
      archiveId: d.identifier,
      downloads: Number(d.downloads) || 0,
    };
  });
}

export async function searchLibriVoxAudiobooks(filters: SearchFilters, rows = 20): Promise<BookItem[]> {
  const qParts = ['collection:librivoxaudio', '-title:thumbs'];
  if (filters.query) qParts.push(`(${filters.query})`);
  if (filters.category) qParts.push(`(${filters.category})`);

  const params = new URLSearchParams({
    q: qParts.join(' AND '),
    sort: filters.sort === 'latest' ? 'publicdate desc' : 'downloads desc',
    rows: String(rows),
    page: String(filters.page || 1),
    output: 'json',
  });
  ['identifier', 'title', 'creator', 'year', 'downloads', 'description', 'subject'].forEach((f) =>
    params.append('fl[]', f)
  );

  const data = await fetchJson(`https://archive.org/advancedsearch.php?${params.toString()}`);
  return (data.response?.docs || []).map((d: any): BookItem => {
    const rawDesc = Array.isArray(d.description) ? d.description[0] : d.description || '';
    const desc = String(rawDesc).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 480);
    return {
      id: `librivox:${d.identifier}`,
      archiveId: d.identifier,
      title: Array.isArray(d.title) ? d.title[0] : d.title || d.identifier,
      authors: Array.isArray(d.creator) ? d.creator.slice(0, 2) : d.creator ? [String(d.creator)] : ['LibriVox Volunteers'],
      publishedYear: Number(d.year) || undefined,
      categories: Array.isArray(d.subject) ? d.subject.slice(0, 4) : ['Audiobook'],
      description: desc || 'Human-narrated public-domain audiobook from LibriVox via Internet Archive.',
      cover: `https://archive.org/services/img/${d.identifier}`,
      mediaType: 'audiobook',
      provider: 'librivox',
      providers: ['librivox'],
      accessStatus: 'Audiobook Available',
      accessUrl: `https://archive.org/details/${d.identifier}`,
      downloads: Number(d.downloads) || 0,
      isHumanNarrated: true,
    };
  });
}

export async function fetchAudiobookTracks(archiveId: string): Promise<AudioTrack[]> {
  const meta = await fetchJson(`https://archive.org/metadata/${encodeURIComponent(archiveId)}`);
  const files: any[] = meta.files || [];
  let mp3s = files.filter((f) => /_64kb\.mp3$/i.test(f.name));
  if (!mp3s.length) mp3s = files.filter((f) => /\.mp3$/i.test(f.name) && !/_128kb\.mp3$/i.test(f.name));
  if (!mp3s.length) mp3s = files.filter((f) => /\.mp3$/i.test(f.name));
  mp3s.sort((a, b) => (Number(a.track) || 0) - (Number(b.track) || 0) || String(a.name).localeCompare(String(b.name)));
  return mp3s.map((f, index) => ({
    index,
    title: f.title || String(f.name).replace(/_64kb\.mp3$|\.mp3$/i, '').replace(/_/g, ' '),
    url: `https://archive.org/download/${encodeURIComponent(archiveId)}/${encodeURIComponent(f.name).replace(/%2F/g, '/')}`,
    length: f.length || '',
  }));
}

export async function fetchArchiveFullText(book: BookItem): Promise<{ chapters: BookChapter[]; label: string } | null> {
  const candidates = [...(book.archiveId ? [book.archiveId] : []), ...(book.iaIds || [])];
  if (!candidates.length) {
    try {
      const cleanTitle = book.title.split(':')[0].replace(/[^\w\s]/g, '').trim();
      const authorWord = (book.authors[0] || '').split(' ').slice(-1)[0]?.replace(/[^\w]/g, '') || '';
      const q = `mediatype:texts AND title:(${cleanTitle})${authorWord ? ` AND creator:(${authorWord})` : ''}`;
      const p = new URLSearchParams({ q, rows: '5', sort: 'downloads desc', output: 'json' });
      p.append('fl[]', 'identifier');
      const found = await fetchJson(`https://archive.org/advancedsearch.php?${p.toString()}`, 10000);
      (found.response?.docs || []).forEach((d: any) => candidates.push(d.identifier));
    } catch {
      return null;
    }
  }

  for (const id of candidates.slice(0, 4)) {
    try {
      const meta = await fetchJson(`https://archive.org/metadata/${encodeURIComponent(id)}`, 10000);
      const txtFile = (meta.files || []).find((f: any) => /_djvu\.txt$/i.test(f.name) || /\.txt$/i.test(f.name));
      if (!txtFile) continue;
      const url = `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(txtFile.name).replace(/%2F/g, '/')}`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const raw = await res.text();
      if (raw.length < 600) continue;
      return { chapters: splitTextIntoChapters(cleanBoilerplate(raw), book.title), label: 'Internet Archive Full Text' };
    } catch {
      // try next candidate
    }
  }
  return null;
}

export function cleanBoilerplate(raw: string): string {
  let text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const start = text.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*?\*\*\*/i);
  if (start && start.index !== undefined) text = text.slice(start.index + start[0].length);
  const end = text.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK/i);
  if (end && end.index !== undefined) text = text.slice(0, end.index);
  return text.trim();
}

export function splitTextIntoChapters(raw: string, fallbackTitle: string): BookChapter[] {
  const clipped = raw.slice(0, 850000);
  const parts = clipped.split(/\n(?=(?:CHAPTER|Chapter|BOOK|Book|PART|Part)\s+(?:[IVXLCDM\d]+)[\s.:—-])/g);
  const makeParas = (s: string) =>
    s
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter((p) => p.length > 0 && p !== '* * *');

  if (parts.length >= 2 && parts.length <= 120) {
    const chs = parts
      .map((p, idx) => {
        const lines = p.trim().split('\n');
        const title = lines[0]?.trim().slice(0, 80) || `Chapter ${idx + 1}`;
        const paragraphs = makeParas(lines.slice(1).join('\n'));
        return paragraphs.length ? { title, paragraphs } : null;
      })
      .filter(Boolean) as BookChapter[];
    if (chs.length) return chs;
  }

  const allParas = makeParas(clipped);
  const chunk = 28;
  const out: BookChapter[] = [];
  for (let i = 0; i < allParas.length; i += chunk) {
    out.push({
      title: allParas.length > chunk ? `Section ${Math.floor(i / chunk) + 1}` : fallbackTitle,
      paragraphs: allParas.slice(i, i + chunk),
    });
  }
  return out.length ? out : [{ title: fallbackTitle, paragraphs: [clipped.slice(0, 2000)] }];
}

export async function pingArchive(): Promise<number> {
  const t0 = performance.now();
  await fetchJson('https://archive.org/advancedsearch.php?q=collection:librivoxaudio&rows=1&output=json', 8000);
  return Math.round(performance.now() - t0);
}

import React, { useEffect, useRef, useState } from 'react';
import {
  X, ChevronLeft, ChevronRight, Bookmark, Volume2, VolumeX,
  List, Search, Maximize2, BookA, Highlighter, Download, ExternalLink, Sparkles,
} from 'lucide-react';
import ePub from 'epubjs';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
import type { BookChapter, BookItem } from '../types';
import { fetchArchiveFullText } from '../lib/providers/internetArchive';
import { lookupWord, type DictionaryResult } from '../lib/dictionary';
import { FileStore } from '../lib/storage';
import { useLibrary } from '../contexts/LibraryContext';
import { useSettings } from '../contexts/SettingsContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface Props {
  book: BookItem | null;
  autoTts?: boolean;
  onClose: () => void;
  onAskAI: (book: BookItem, excerpt?: string) => void;
}

const READER_THEMES: Record<string, { bg: string; bar: string; text: string; muted: string; border: string }> = {
  light: { bg: '#fafaf9', bar: '#f1f0ec', text: '#1c1917', muted: '#6b645c', border: '#e2dfd8' },
  sepia: { bg: '#f2e6cf', bar: '#e8d8ba', text: '#3a2d1c', muted: '#756146', border: '#d4c2a1' },
  dark: { bg: '#0c0e12', bar: '#13171e', text: '#e2e4e9', muted: '#949aa8', border: '#232936' },
  slate: { bg: '#161e2a', bar: '#111722', text: '#dce6f4', muted: '#8fa3be', border: '#263244' },
};

const FONT_MAP = {
  lora: '"Lora", Georgia, serif',
  merriweather: '"Merriweather", Georgia, serif',
  inter: '"Inter", system-ui, sans-serif',
  mono: 'Consolas, "Cascadia Code", monospace',
};

export const ReaderOverlay: React.FC<Props> = ({ book, autoTts = false, onClose, onAskAI }) => {
  const { settings, updateReader } = useSettings();
  const { progress, setReadingProgress, highlights, addHighlight, removeHighlight, bookmarks, toggleBookmark, addHistory } = useLibrary();

  const [mode, setMode] = useState<'text' | 'epub' | 'pdf'>('text');
  const [loading, setLoading] = useState(true);
  const [sourceLabel, setSourceLabel] = useState('');
  const [chapters, setChapters] = useState<BookChapter[]>([]);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'toc' | 'highlights' | 'bookmarks' | 'search' | 'dict'>('toc');
  const [aaOpen, setAaOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [dictResult, setDictResult] = useState<DictionaryResult | null>(null);
  const [dictErr, setDictErr] = useState('');
  const [dictInput, setDictInput] = useState('');
  const [selText, setSelText] = useState('');
  const [ttsOn, setTtsOn] = useState(false);
  const [ttsIdx, setTtsIdx] = useState(0);
  const [ttsSpeed, setTtsSpeed] = useState(1);

  // EPUB.js refs
  const epubMountRef = useRef<HTMLDivElement | null>(null);
  const epubRenditionRef = useRef<any>(null);
  const [epubToc, setEpubToc] = useState<{ label: string; href: string }[]>([]);

  // PDF.js refs
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<any>(null);
  const [pdfPage, setPdfPage] = useState(1);
  const [pdfTotal, setPdfTotal] = useState(1);

  const viewportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!book) return;
    let cancelled = false;
    setLoading(true);
    setChapters([]);
    setEpubToc([]);
    setSourceLabel('');
    setSelText('');
    setTtsOn(false);
    window.speechSynthesis?.cancel();
    addHistory({ bookId: book.id, title: book.title, type: 'read', minutes: 1 });

    (async () => {
      try {
        // Local uploaded file (EPUB / PDF / TXT via IndexedDB)
        if (book.provider === 'uploaded') {
          const blob = await FileStore.get(book.id);
          if (!blob) throw new Error('Uploaded file not found in local storage.');
          if (book.localFormat === 'epub') {
            setMode('epub');
            setSourceLabel('Local EPUB (epub.js)');
            setLoading(false);
            setTimeout(async () => {
              if (!epubMountRef.current || cancelled) return;
              epubMountRef.current.innerHTML = '';
              const ab = await blob.arrayBuffer();
              const epubBook = ePub(ab);
              const rendition = epubBook.renderTo(epubMountRef.current, { width: '100%', height: '100%', spread: 'auto' });
              epubRenditionRef.current = rendition;
              await rendition.display(progress[book.id]?.location || undefined);
              const nav = await epubBook.loaded.navigation;
              setEpubToc((nav.toc || []).map((t: any) => ({ label: t.label, href: t.href })));
              rendition.on('relocated', (loc: any) => {
                const pct = Math.round((loc?.start?.percentage || 0) * 100);
                setReadingProgress({ bookId: book.id, chapterIdx: 0, location: loc?.start?.cfi || '', scrollRatio: 0, pct });
              });
            }, 50);
            return;
          }
          if (book.localFormat === 'pdf') {
            setMode('pdf');
            setSourceLabel('Local PDF (PDF.js)');
            const ab = await blob.arrayBuffer();
            const doc = await pdfjsLib.getDocument({ data: ab }).promise;
            pdfDocRef.current = doc;
            setPdfTotal(doc.numPages);
            const savedPage = Math.max(1, Number(progress[book.id]?.location) || 1);
            setPdfPage(Math.min(savedPage, doc.numPages));
            setLoading(false);
            return;
          }
          // TXT upload
          const text = await blob.text();
          const { splitTextIntoChapters } = await import('../lib/providers/internetArchive');
          if (!cancelled) {
            setMode('text');
            setChapters(splitTextIntoChapters(text, book.title));
            setSourceLabel('Local TXT');
            setChapterIdx(Math.min(progress[book.id]?.chapterIdx || 0, 999));
            setLoading(false);
          }
          return;
        }

        // Built-in offline sample
        if (book.sampleChapters?.length) {
          setMode('text');
          setChapters(book.sampleChapters);
          setSourceLabel('Public-Domain Sample (Offline)');
          setChapterIdx(Math.min(progress[book.id]?.chapterIdx || 0, book.sampleChapters.length - 1));
          setLoading(false);
          if (autoTts) setTimeout(() => startSpeech(book.sampleChapters!, 0), 250);
          return;
        }

        // Fetch legitimate full text from Internet Archive (CORS-enabled)
        const ia = await fetchArchiveFullText(book);
        if (!cancelled && ia) {
          setMode('text');
          setChapters(ia.chapters);
          setSourceLabel(ia.label);
          setChapterIdx(Math.min(progress[book.id]?.chapterIdx || 0, ia.chapters.length - 1));
          setLoading(false);
          if (autoTts) setTimeout(() => startSpeech(ia.chapters, 0), 250);
          return;
        }

        // Fallback: Honest preview notice + authorized source link (never fabricate text)
        if (!cancelled) {
          setMode('text');
          setSourceLabel('Preview / Access Info');
          setChapters([
            {
              title: book.title,
              paragraphs: [
                `Authors: ${book.authors.join(', ')}`,
                book.description || 'Full text is not directly streamable from this provider without licensing, borrowing, or a local copy.',
                `Access status: ${book.accessStatus}. Use the authorized link below to borrow, preview, or purchase legally — or upload your own DRM-free EPUB / PDF / TXT copy in My Library.`,
              ],
              externalUrl: book.accessUrl,
            },
          ]);
          setChapterIdx(0);
          setLoading(false);
        }
      } catch (e: any) {
        if (!cancelled) {
          setMode('text');
          setChapters([{ title: book.title, paragraphs: [`Could not load book content: ${e?.message || 'Unknown error'}`], externalUrl: book.accessUrl }]);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      window.speechSynthesis?.cancel();
      epubRenditionRef.current?.destroy?.();
    };
  }, [book?.id]);

  // Render PDF page when page changes
  useEffect(() => {
    if (mode !== 'pdf' || !pdfDocRef.current || !pdfCanvasRef.current || !book) return;
    let active = true;
    pdfDocRef.current.getPage(pdfPage).then((page: any) => {
      if (!active || !pdfCanvasRef.current) return;
      const vp = page.getViewport({ scale: 1.45 });
      const canvas = pdfCanvasRef.current;
      canvas.width = vp.width;
      canvas.height = vp.height;
      page.render({ canvasContext: canvas.getContext('2d')!, viewport: vp });
      setReadingProgress({ bookId: book.id, chapterIdx: 0, location: String(pdfPage), scrollRatio: 0, pct: Math.round((pdfPage / pdfTotal) * 100) });
    });
    return () => { active = false; };
  }, [mode, pdfPage, pdfTotal, loading]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!book) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key.toLowerCase() === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [book, mode, chapterIdx, chapters.length, pdfPage, pdfTotal]);

  if (!book) return null;

  const rt = settings.reader.theme === 'custom'
    ? { bg: settings.reader.customBg, bar: settings.reader.customBg, text: settings.reader.customText, muted: settings.reader.customText, border: 'rgba(127,127,127,0.25)' }
    : READER_THEMES[settings.reader.theme] || READER_THEMES.sepia;

  const bookHighlights = highlights.filter((h) => h.bookId === book.id);
  const bookBookmarks = bookmarks.filter((b) => b.bookId === book.id);
  const activeChapter = chapters[chapterIdx];

  const handleNext = () => {
    if (mode === 'epub') epubRenditionRef.current?.next();
    else if (mode === 'pdf') setPdfPage((p) => Math.min(pdfTotal, p + 1));
    else if (chapterIdx < chapters.length - 1) {
      const next = chapterIdx + 1;
      setChapterIdx(next);
      viewportRef.current?.scrollTo({ top: 0 });
      setReadingProgress({ bookId: book.id, chapterIdx: next, scrollRatio: 0, pct: Math.round(((next + 1) / chapters.length) * 100) });
    }
  };

  const handlePrev = () => {
    if (mode === 'epub') epubRenditionRef.current?.prev();
    else if (mode === 'pdf') setPdfPage((p) => Math.max(1, p - 1));
    else if (chapterIdx > 0) {
      const prev = chapterIdx - 1;
      setChapterIdx(prev);
      viewportRef.current?.scrollTo({ top: 0 });
      setReadingProgress({ bookId: book.id, chapterIdx: prev, scrollRatio: 0, pct: Math.round(((prev + 1) / chapters.length) * 100) });
    }
  };

  const startSpeech = (chs = chapters, startIdx = ttsIdx) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const paras = chs[chapterIdx]?.paragraphs || [];
    if (startIdx >= paras.length) {
      setTtsOn(false);
      return;
    }
    setTtsOn(true);
    setTtsIdx(startIdx);
    const u = new SpeechSynthesisUtterance(paras[startIdx]);
    u.rate = ttsSpeed;
    u.onend = () => startSpeech(chs, startIdx + 1);
    window.speechSynthesis.speak(u);
  };

  const stopSpeech = () => {
    window.speechSynthesis?.cancel();
    setTtsOn(false);
  };

  const doDictionary = async (w: string) => {
    setDictInput(w);
    setDrawerOpen(true);
    setDrawerTab('dict');
    setDictErr('');
    setDictResult(null);
    try {
      setDictResult(await lookupWord(w));
    } catch (e: any) {
      setDictErr(e?.message || 'Lookup failed');
    }
  };

  const exportNotes = () => {
    const md = bookHighlights.map((h) => `> ${h.text}\n${h.note ? `\nNote: ${h.note}\n` : ''}\n— Chapter ${h.chapterIdx + 1}`).join('\n\n---\n\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`# Notes: ${book.title}\n\n${md}`], { type: 'text/markdown' }));
    a.download = `${book.title.replace(/[^a-z0-9]/gi, '_')}_notes.md`;
    a.click();
  };

  const renderParaText = (text: string) => {
    const matches = bookHighlights.filter((h) => h.chapterIdx === chapterIdx && text.includes(h.text));
    if (!matches.length) return text;
    let html = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    matches.forEach((m) => {
      const escaped = m.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      html = html.replace(escaped, `<mark class="reader-mark-${m.color}">${escaped}</mark>`);
    });
    return <span dangerouslySetInnerHTML={{ __html: html }} />;
  };

  const pctDisplay = mode === 'pdf'
    ? Math.round((pdfPage / pdfTotal) * 100)
    : chapters.length
    ? Math.round(((chapterIdx + 1) / chapters.length) * 100)
    : 0;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col"
      style={{ backgroundColor: rt.bg, color: rt.text }}
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2 px-4 py-2.5 border-b" style={{ backgroundColor: rt.bar, borderColor: rt.border }}>
        <div className="flex items-center gap-2 min-w-0">
          <button onClick={() => { stopSpeech(); onClose(); }} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-black/10 cursor-pointer flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" /> Exit
          </button>
          <button onClick={() => setDrawerOpen((v) => !v)} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer" title="Contents, Highlights & Search">
            <List className="w-4 h-4" />
          </button>
          <div className="min-w-0 pl-1 hidden sm:block">
            <p className="text-xs font-bold truncate max-w-[260px]">{book.title}</p>
            <p className="text-[11px] truncate max-w-[260px]" style={{ color: rt.muted }}>
              {sourceLabel || book.authors[0]}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button onClick={() => { setDrawerOpen(true); setDrawerTab('search'); }} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer" title="Search in book">
            <Search className="w-4 h-4" />
          </button>
          <button onClick={() => { setDrawerOpen(true); setDrawerTab('dict'); }} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer" title="Dictionary">
            <BookA className="w-4 h-4" />
          </button>
          {mode === 'text' && (
            <button
              onClick={() => (ttsOn ? stopSpeech() : startSpeech(chapters, ttsIdx))}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${ttsOn ? 'bg-emerald-600 text-white' : 'hover:bg-black/10'}`}
              title="Generated Speech Read-Aloud (not human narration)"
            >
              {ttsOn ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span className="hidden md:inline">{ttsOn ? 'Stop TTS' : 'TTS'}</span>
            </button>
          )}
          <button onClick={() => onAskAI(book, selText || activeChapter?.paragraphs.slice(0, 2).join(' '))} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer" title="Ask AI Assistant">
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            onClick={() => toggleBookmark({ bookId: book.id, chapterIdx, scrollRatio: 0, location: mode === 'pdf' ? String(pdfPage) : '', label: mode === 'pdf' ? `Page ${pdfPage}` : activeChapter?.title || `Ch ${chapterIdx + 1}` })}
            className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer"
            title="Bookmark position"
          >
            <Bookmark className="w-4 h-4" />
          </button>
          <button onClick={() => setAaOpen((v) => !v)} className="px-2.5 py-1 rounded-lg text-sm font-bold hover:bg-black/10 cursor-pointer" title="Typography & Theme">
            Aa
          </button>
          <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer" title="Fullscreen (F)">
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Aa Settings Popover */}
      {aaOpen && (
        <div className="absolute top-14 right-4 z-30 w-80 rounded-2xl border shadow-2xl p-4 space-y-4" style={{ backgroundColor: rt.bar, borderColor: rt.border }}>
          <div>
            <p className="text-[11px] font-semibold uppercase mb-1.5" style={{ color: rt.muted }}>Theme</p>
            <div className="grid grid-cols-4 gap-1.5">
              {(['light', 'sepia', 'dark', 'slate'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => updateReader({ theme: t })}
                  className={`py-1.5 rounded-lg text-xs font-semibold capitalize border-2 cursor-pointer ${settings.reader.theme === t ? 'border-emerald-500' : 'border-transparent'}`}
                  style={{ backgroundColor: READER_THEMES[t].bg, color: READER_THEMES[t].text }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase mb-1.5" style={{ color: rt.muted }}>Font</p>
            <div className="grid grid-cols-4 gap-1.5">
              {(['lora', 'merriweather', 'inter', 'mono'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => updateReader({ font: f })}
                  className={`py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer capitalize ${settings.reader.font === f ? 'border-emerald-500 bg-emerald-500/15' : ''}`}
                  style={{ fontFamily: FONT_MAP[f], borderColor: settings.reader.font === f ? undefined : rt.border }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1"><span>Font Size</span><span>{settings.reader.fontSize}px</span></div>
            <input type="range" min={14} max={30} value={settings.reader.fontSize} onChange={(e) => updateReader({ fontSize: Number(e.target.value) })} className="w-full accent-emerald-500" />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1"><span>Line Height</span><span>{settings.reader.lineHeight}</span></div>
            <input type="range" min={1.35} max={2.3} step={0.05} value={settings.reader.lineHeight} onChange={(e) => updateReader({ lineHeight: Number(e.target.value) })} className="w-full accent-emerald-500" />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1"><span>Page Width</span><span>{settings.reader.maxWidth}px</span></div>
            <input type="range" min={560} max={1040} step={20} value={settings.reader.maxWidth} onChange={(e) => updateReader({ maxWidth: Number(e.target.value) })} className="w-full accent-emerald-500" />
          </div>
          {ttsOn && (
            <div>
              <div className="flex justify-between text-xs mb-1"><span>TTS Speed (Generated Speech)</span><span>{ttsSpeed}×</span></div>
              <input type="range" min={0.6} max={2.2} step={0.1} value={ttsSpeed} onChange={(e) => setTtsSpeed(Number(e.target.value))} className="w-full accent-emerald-500" />
            </div>
          )}
        </div>
      )}

      {/* Main Body */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Drawer */}
        {drawerOpen && (
          <aside className="w-80 max-w-[85vw] border-r flex flex-col shrink-0 z-20" style={{ backgroundColor: rt.bar, borderColor: rt.border }}>
            <div className="flex border-b text-[11px] font-semibold" style={{ borderColor: rt.border }}>
              {(['toc', 'highlights', 'bookmarks', 'search', 'dict'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setDrawerTab(t)}
                  className={`flex-1 py-2.5 capitalize cursor-pointer border-b-2 ${drawerTab === t ? 'border-emerald-500 text-emerald-500' : 'border-transparent'}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
              {drawerTab === 'toc' && (
                mode === 'epub'
                  ? epubToc.map((t, i) => (
                      <button key={i} onClick={() => { epubRenditionRef.current?.display(t.href); setDrawerOpen(false); }} className="w-full text-left px-3 py-2 rounded-lg hover:bg-black/10 cursor-pointer">
                        {t.label}
                      </button>
                    ))
                  : chapters.map((c, i) => (
                      <button
                        key={i}
                        onClick={() => { setChapterIdx(i); setDrawerOpen(false); }}
                        className={`w-full text-left px-3 py-2 rounded-lg cursor-pointer ${i === chapterIdx ? 'bg-emerald-500/20 font-bold' : 'hover:bg-black/10'}`}
                      >
                        {c.title}
                      </button>
                    ))
              )}

              {drawerTab === 'highlights' && (
                <>
                  {bookHighlights.length > 0 && (
                    <button onClick={exportNotes} className="w-full py-1.5 rounded-lg border flex items-center justify-center gap-1 cursor-pointer mb-2" style={{ borderColor: rt.border }}>
                      <Download className="w-3.5 h-3.5" /> Export Notes (.md)
                    </button>
                  )}
                  {bookHighlights.length === 0 && <p style={{ color: rt.muted }}>Select text while reading to highlight or add a note.</p>}
                  {bookHighlights.map((h) => (
                    <div key={h.id} className="p-2.5 rounded-lg border space-y-1" style={{ borderColor: rt.border }}>
                      <p className="italic">“{h.text}”</p>
                      {h.note && <p className="text-[11px]" style={{ color: rt.muted }}>Note: {h.note}</p>}
                      <div className="flex justify-between pt-1">
                        <button onClick={() => setChapterIdx(h.chapterIdx)} className="underline cursor-pointer">Ch {h.chapterIdx + 1}</button>
                        <button onClick={() => removeHighlight(h.id)} className="text-rose-500 cursor-pointer">Remove</button>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {drawerTab === 'bookmarks' && (
                <>
                  {bookBookmarks.length === 0 && <p style={{ color: rt.muted }}>Click the bookmark icon to save your place.</p>}
                  {bookBookmarks.map((bm) => (
                    <button key={bm.id} onClick={() => mode === 'pdf' ? setPdfPage(Number(bm.location) || 1) : setChapterIdx(bm.chapterIdx)} className="w-full text-left px-3 py-2 rounded-lg hover:bg-black/10 cursor-pointer">
                      🔖 {bm.label}
                    </button>
                  ))}
                </>
              )}

              {drawerTab === 'search' && (
                <>
                  <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Find in book…" className="w-full px-3 py-2 rounded-lg border bg-transparent outline-none" style={{ borderColor: rt.border }} />
                  {searchQ.trim().length > 1 && chapters.flatMap((ch, ci) =>
                    ch.paragraphs.filter((p) => p.toLowerCase().includes(searchQ.toLowerCase())).slice(0, 4).map((p, pi) => (
                      <button key={`${ci}-${pi}`} onClick={() => setChapterIdx(ci)} className="w-full text-left p-2 rounded-lg hover:bg-black/10 cursor-pointer">
                        <p className="font-bold">{ch.title}</p>
                        <p className="line-clamp-2 opacity-80">{p}</p>
                      </button>
                    ))
                  ).slice(0, 25)}
                </>
              )}

              {drawerTab === 'dict' && (
                <div className="space-y-3">
                  <form onSubmit={(e) => { e.preventDefault(); doDictionary(dictInput); }} className="flex gap-1.5">
                    <input value={dictInput} onChange={(e) => setDictInput(e.target.value)} placeholder="Look up word…" className="flex-1 px-2.5 py-1.5 rounded-lg border bg-transparent outline-none" style={{ borderColor: rt.border }} />
                    <button className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">Go</button>
                  </form>
                  {dictErr && <p className="text-rose-500">{dictErr}</p>}
                  {dictResult && (
                    <div className="space-y-2">
                      <div>
                        <p className="text-base font-bold">{dictResult.word}</p>
                        {dictResult.phonetic && <p style={{ color: rt.muted }}>{dictResult.phonetic}</p>}
                      </div>
                      {dictResult.meanings.map((m, i) => (
                        <div key={i}>
                          <p className="font-semibold italic text-emerald-500">{m.partOfSpeech}</p>
                          <ul className="list-disc pl-4 space-y-1">
                            {m.definitions.map((d, j) => <li key={j}>{d}</li>)}
                          </ul>
                          {m.example && <p className="mt-1 opacity-75">“{m.example}”</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Viewport */}
        <div
          ref={viewportRef}
          className="flex-1 overflow-y-auto flex justify-center relative"
          onMouseUp={() => {
            const t = window.getSelection()?.toString().trim() || '';
            setSelText(t.length >= 2 ? t : '');
          }}
        >
          {loading ? (
            <div className="flex items-center justify-center w-full text-sm opacity-75">Loading reader…</div>
          ) : mode === 'epub' ? (
            <div ref={epubMountRef} className="w-full h-full" />
          ) : mode === 'pdf' ? (
            <div className="py-6 flex flex-col items-center">
              <canvas ref={pdfCanvasRef} className="max-w-full shadow-2xl rounded-lg" />
            </div>
          ) : (
            <article
              className="w-full py-12"
              style={{
                maxWidth: `${settings.reader.maxWidth}px`,
                paddingLeft: `${settings.reader.marginPx}px`,
                paddingRight: `${settings.reader.marginPx}px`,
                fontFamily: FONT_MAP[settings.reader.font],
                fontSize: `${settings.reader.fontSize}px`,
                lineHeight: settings.reader.lineHeight,
              }}
            >
              {activeChapter && (
                <>
                  <h2 className="text-[1.5em] font-bold text-center mb-8 leading-snug">{activeChapter.title}</h2>
                  <div className="space-y-5">
                    {activeChapter.paragraphs.map((p, i) => (
                      <p key={i} className={`text-justify ${ttsOn && ttsIdx === i ? 'bg-emerald-500/20 rounded-lg px-2 py-1 -mx-2' : ''}`}>
                        {renderParaText(p)}
                      </p>
                    ))}
                  </div>
                  {activeChapter.externalUrl && (
                    <div className="mt-10 text-center">
                      <a
                        href={activeChapter.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-500"
                      >
                        <ExternalLink className="w-4 h-4" /> Open Authorized Source Page
                      </a>
                    </div>
                  )}
                </>
              )}
            </article>
          )}

          {/* Selection Action Bar */}
          {selText && (
            <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-3 py-2 rounded-full bg-slate-900 text-white border border-white/15 shadow-2xl">
              <Highlighter className="w-3.5 h-3.5 text-amber-400" />
              {(['yellow', 'green', 'blue', 'pink'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    addHighlight({ bookId: book.id, bookTitle: book.title, chapterIdx, text: selText, color: c });
                    setSelText('');
                    window.getSelection()?.removeAllRanges();
                  }}
                  className="w-4 h-4 rounded-full cursor-pointer border border-white/40"
                  style={{ background: c === 'yellow' ? '#facc15' : c === 'green' ? '#34d399' : c === 'blue' ? '#60a5fa' : '#f472b6' }}
                  title={`Highlight ${c}`}
                />
              ))}
              <button
                onClick={() => {
                  const note = window.prompt('Add note for highlight:');
                  if (note !== null) addHighlight({ bookId: book.id, bookTitle: book.title, chapterIdx, text: selText, color: 'yellow', note });
                  setSelText('');
                }}
                className="text-xs px-2 py-0.5 hover:bg-white/10 rounded cursor-pointer"
              >
                + Note
              </button>
              <button onClick={() => doDictionary(selText.split(/\s+/)[0])} className="text-xs px-2 py-0.5 hover:bg-white/10 rounded cursor-pointer">
                Define
              </button>
              <button onClick={() => onAskAI(book, selText)} className="text-xs px-2 py-0.5 hover:bg-white/10 rounded cursor-pointer text-emerald-400">
                Explain
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="flex items-center justify-between gap-4 px-4 py-2.5 border-t text-xs" style={{ backgroundColor: rt.bar, borderColor: rt.border }}>
        <button onClick={handlePrev} className="px-3 py-1.5 rounded-lg hover:bg-black/10 font-semibold flex items-center gap-1 cursor-pointer">
          <ChevronLeft className="w-4 h-4" /> Prev
        </button>
        <div className="flex-1 max-w-md flex flex-col gap-1">
          <div className="h-1.5 rounded-full overflow-hidden bg-black/15">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pctDisplay}%` }} />
          </div>
          <div className="flex justify-between" style={{ color: rt.muted }}>
            <span>{mode === 'pdf' ? `Page ${pdfPage} of ${pdfTotal}` : `Chapter ${chapterIdx + 1} of ${chapters.length || 1}`}</span>
            <span>{pctDisplay}%</span>
          </div>
        </div>
        <button onClick={handleNext} className="px-3 py-1.5 rounded-lg hover:bg-black/10 font-semibold flex items-center gap-1 cursor-pointer">
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};

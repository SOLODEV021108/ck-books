import React, { useEffect, useState } from 'react';
import { Download, Upload, Trash2, FileText } from 'lucide-react';
import type { BookItem, ShelfStatus } from '../types';
import { useLibrary } from '../contexts/LibraryContext';
import { FileStore } from '../lib/storage';
import { BookCard } from '../components/BookCard';

export const LibraryPage: React.FC<{ onSelectBook: (b: BookItem) => void }> = ({ onSelectBook }) => {
  const { library, highlights, removeHighlight, exportBackup, importBackup } = useLibrary();
  const [tab, setTab] = useState<'all' | ShelfStatus | 'favorites' | 'uploaded' | 'highlights'>('all');
  const [storeInfo, setStoreInfo] = useState({ count: 0, bytes: 0 });

  useEffect(() => {
    FileStore.totalBytes().then(setStoreInfo);
  }, [library.length]);

  const filtered = library.filter((e) => {
    if (tab === 'all') return true;
    if (tab === 'favorites') return e.favorite;
    if (tab === 'uploaded') return e.book.provider === 'uploaded';
    return e.shelf === tab;
  });

  const handleExport = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportBackup()], { type: 'application/json' }));
    a.download = 'ck-books-backup.json';
    a.click();
  };

  const handleExportNotes = () => {
    const md = highlights.map((h) => `> ${h.text}\n${h.note ? `\nNote: ${h.note}\n` : ''}\n— *${h.bookTitle}* (Ch ${h.chapterIdx + 1})`).join('\n\n---\n\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`# CK BOOKS Highlights\n\n${md}`], { type: 'text/markdown' }));
    a.download = 'nexus-highlights.md';
    a.click();
  };

  const handleRestore = async (file?: File) => {
    if (!file) return;
    try {
      importBackup(await file.text());
      alert('Library backup restored!');
    } catch {
      alert('Invalid backup JSON file.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">My Library</h1>
          <p className="text-sm nx-muted mt-1">
            {library.length} items • {storeInfo.count} local upload(s) ({(storeInfo.bytes / 1024 / 1024).toFixed(2)} MB in IndexedDB)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleExport} className="px-3 py-2 rounded-xl border nx-surface-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:border-emerald-500">
            <Download className="w-3.5 h-3.5" /> Export Backup
          </button>
          <label className="px-3 py-2 rounded-xl border nx-surface-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:border-emerald-500">
            <Upload className="w-3.5 h-3.5" /> Restore Backup
            <input type="file" accept=".json" hidden onChange={(e) => { handleRestore(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {([
          ['all', 'All'],
          ['reading', 'Currently Reading'],
          ['want', 'Want to Read'],
          ['completed', 'Completed'],
          ['abandoned', 'Abandoned'],
          ['favorites', 'Favorites'],
          ['uploaded', 'Uploaded'],
          ['highlights', `Highlights (${highlights.length})`],
        ] as const).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${tab === k ? 'nx-accent-bg border-emerald-500' : 'nx-surface hover:border-emerald-500/50'}`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === 'highlights' ? (
        <div className="space-y-3">
          {highlights.length > 0 && (
            <div className="flex justify-end">
              <button onClick={handleExportNotes} className="px-3 py-1.5 rounded-lg border nx-surface-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                <FileText className="w-3.5 h-3.5" /> Export Markdown
              </button>
            </div>
          )}
          {highlights.length === 0 ? (
            <div className="rounded-2xl border border-dashed nx-surface p-12 text-center nx-muted">
              No highlights yet. Select text inside the Kindle reader to highlight or add notes.
            </div>
          ) : (
            highlights.map((h) => (
              <div key={h.id} className="p-4 rounded-xl border nx-surface flex justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-serif-book text-sm italic">“{h.text}”</p>
                  {h.note && <p className="text-xs nx-muted">Note: {h.note}</p>}
                  <p className="text-[11px] text-emerald-400">{h.bookTitle} • Chapter {h.chapterIdx + 1}</p>
                </div>
                <button onClick={() => removeHighlight(h.id)} className="text-rose-400 p-1.5 hover:bg-rose-500/10 rounded-lg h-fit cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed nx-surface p-12 text-center nx-muted">
          No books in this shelf yet. Save books from Discover or upload your own EPUB / PDF / TXT file.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((e) => <BookCard key={e.book.id} book={e.book} onClick={onSelectBook} />)}
        </div>
      )}
    </div>
  );
};

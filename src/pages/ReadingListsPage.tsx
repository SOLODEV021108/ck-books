import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { BookItem } from '../types';
import { useLibrary } from '../contexts/LibraryContext';
import { BookCard } from '../components/BookCard';

export const ReadingListsPage: React.FC<{ onSelectBook: (b: BookItem) => void }> = ({ onSelectBook }) => {
  const { collections, library, createCollection, deleteCollection } = useLibrary();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createCollection(name.trim(), desc.trim());
    setName('');
    setDesc('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Reading Lists &amp; Collections</h1>
        <p className="text-sm nx-muted mt-1">Organize books into custom themed shelves, study plans, and yearly reading challenges.</p>
      </div>

      <form onSubmit={handleCreate} className="rounded-2xl border nx-surface p-4 flex flex-wrap gap-2.5">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New collection name (e.g. AI Mastery 2026)" className="flex-1 min-w-[200px] rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
        <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Short description (optional)" className="flex-1 min-w-[200px] rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
        <button className="nx-accent-bg px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 cursor-pointer">
          <Plus className="w-4 h-4" /> Create List
        </button>
      </form>

      {collections.length === 0 ? (
        <div className="rounded-2xl border border-dashed nx-surface p-12 text-center nx-muted">
          Create your first collection above, then add books from any book detail card.
        </div>
      ) : (
        <div className="space-y-6">
          {collections.map((c) => {
            const books = c.bookIds.map((id) => library.find((e) => e.book.id === id)?.book).filter(Boolean) as BookItem[];
            return (
              <section key={c.id} className="rounded-2xl border nx-surface p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold">{c.name}</h2>
                    {c.description && <p className="text-xs nx-muted">{c.description}</p>}
                    <p className="text-[11px] text-emerald-400 mt-1">{books.length} item(s)</p>
                  </div>
                  <button onClick={() => deleteCollection(c.id)} className="text-rose-400 p-2 rounded-lg hover:bg-rose-500/10 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
                {books.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                    {books.map((b) => <BookCard key={b.id} book={b} onClick={onSelectBook} />)}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

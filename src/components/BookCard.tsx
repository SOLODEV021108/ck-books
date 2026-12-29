import React, { useState } from 'react';
import { Headphones, Star, Heart } from 'lucide-react';
import type { BookItem } from '../types';
import { ACCESS_BADGE_STYLES, PROVIDERS_META } from '../lib/constants';
import { useLibrary } from '../contexts/LibraryContext';

interface Props {
  book: BookItem;
  onClick: (book: BookItem) => void;
}

export const BookCard: React.FC<Props> = ({ book, onClick }) => {
  const { library } = useLibrary();
  const [imgErr, setImgErr] = useState(false);
  const saved = library.find((e) => e.book.id === book.id);
  const badgeClass = ACCESS_BADGE_STYLES[book.accessStatus] || ACCESS_BADGE_STYLES['Metadata Only'];
  const providerLabel = PROVIDERS_META[book.provider]?.badge || book.provider;

  return (
    <article
      onClick={() => onClick(book)}
      className="group rounded-xl overflow-hidden border nx-surface cursor-pointer flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-black/30"
    >
      <div className="relative aspect-[2/3] bg-gradient-to-br from-slate-800 to-slate-950 overflow-hidden">
        {book.cover && !imgErr ? (
          <img
            src={book.cover}
            alt={book.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={() => setImgErr(true)}
          />
        ) : (
          <div className="w-full h-full p-4 flex flex-col justify-between bg-gradient-to-br from-emerald-950/90 via-slate-900 to-slate-950">
            <span className="text-[10px] uppercase tracking-widest text-emerald-400 font-semibold">{book.mediaType}</span>
            <p className="font-serif-book text-sm font-semibold text-white line-clamp-4 leading-snug">{book.title}</p>
            <p className="text-[11px] text-slate-300 truncate">{book.authors[0] || 'Unknown'}</p>
          </div>
        )}

        <div className="absolute top-2 left-2 flex flex-col gap-1">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border bg-slate-950/85 backdrop-blur-md shadow ${badgeClass}`}>
            {book.mediaType === 'audiobook' && <Headphones className="w-2.5 h-2.5 inline mr-1 -mt-0.5" />}
            {book.accessStatus}
          </span>
        </div>

        {saved?.favorite && (
          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-rose-500/90 text-white grid place-items-center shadow">
            <Heart className="w-3 h-3 fill-current" />
          </span>
        )}
      </div>

      <div className="p-3 flex flex-col flex-1 gap-1">
        <h3 className="text-[13.5px] font-semibold leading-snug line-clamp-2 group-hover:text-emerald-400 transition-colors">
          {book.title}
        </h3>
        <p className="text-xs nx-muted truncate">{book.authors.join(', ') || 'Unknown Author'}</p>

        <div className="mt-auto pt-2 flex items-center justify-between gap-2 text-[11px] nx-muted">
          <span className="truncate px-1.5 py-0.5 rounded bg-white/5 border border-white/10">
            {book.providers && book.providers.length > 1 ? `${providerLabel} +${book.providers.length - 1}` : providerLabel}
          </span>
          <span className="shrink-0 flex items-center gap-1">
            {book.rating ? (
              <><Star className="w-3 h-3 text-amber-400 fill-amber-400" />{book.rating.toFixed(1)}</>
            ) : (
              book.publishedYear || ''
            )}
          </span>
        </div>
      </div>
    </article>
  );
};

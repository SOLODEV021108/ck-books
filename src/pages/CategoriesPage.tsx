import React from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '../lib/constants';

export const CategoriesPage: React.FC = () => {
  const groups = Array.from(new Set(CATEGORIES.map((c) => c.group)));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Categories</h1>
        <p className="text-sm nx-muted mt-1">All {CATEGORIES.length} global catalogue categories — fiction, dark romance, tech, cybersecurity, academic, manga, manhwa &amp; more.</p>
      </div>

      {groups.map((g) => (
        <section key={g} className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-widest text-emerald-400">{g}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {CATEGORIES.filter((c) => c.group === g).map((c) => (
              <Link
                key={c.slug}
                to={`/discover?category=${encodeURIComponent(c.query)}`}
                className="p-4 rounded-2xl border nx-surface hover:border-emerald-500/60 hover:-translate-y-0.5 transition-all"
              >
                <p className="font-bold text-sm">{c.name}</p>
                <p className="text-[11px] nx-muted mt-1">Explore titles →</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

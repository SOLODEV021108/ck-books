import React from 'react';
import { BarChart3, BookOpen, Headphones, Highlighter, Star } from 'lucide-react';
import { useLibrary } from '../contexts/LibraryContext';

export const StatsPage: React.FC = () => {
  const { library, highlights, reviews, history, progress, listening } = useLibrary();

  const completed = library.filter((e) => e.shelf === 'completed').length;
  const reading = library.filter((e) => e.shelf === 'reading').length;
  const audioCount = library.filter((e) => e.book.mediaType === 'audiobook').length;
  const avgProgress = Object.values(progress).length
    ? Math.round(Object.values(progress).reduce((s, p) => s + p.pct, 0) / Object.values(progress).length)
    : 0;
  const totalListenedMins = Math.round(
    Object.values(listening).reduce((s, l) => s + (l.positionSec || 0), 0) / 60
  );

  // Category breakdown
  const catCounts: Record<string, number> = {};
  library.forEach((e) => e.book.categories.slice(0, 2).forEach((c) => { catCounts[c] = (catCounts[c] || 0) + 1; }));
  const topCats = Object.entries(catCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maxCat = Math.max(1, ...topCats.map((x) => x[1]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
          <BarChart3 className="w-7 h-7 text-emerald-400" /> Reading Statistics
        </h1>
        <p className="text-sm nx-muted mt-1">Track your reading progress, highlights, audiobook time, and genre breakdown.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Saved', value: library.length, icon: BookOpen },
          { label: 'Completed Books', value: completed, icon: Star },
          { label: 'Listening Minutes', value: `${totalListenedMins}m`, icon: Headphones },
          { label: 'Highlights & Notes', value: highlights.length, icon: Highlighter },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border nx-surface p-5">
            <Icon className="w-5 h-5 text-emerald-400 mb-3" />
            <p className="text-3xl font-extrabold">{value}</p>
            <p className="text-xs nx-muted mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border nx-surface p-5 space-y-3">
          <h2 className="font-bold">Top Genres in Your Library</h2>
          {topCats.length === 0 ? <p className="text-xs nx-muted">Add books to your library to see your genre distribution.</p> : (
            <div className="space-y-2.5">
              {topCats.map(([cat, count]) => (
                <div key={cat}>
                  <div className="flex justify-between text-xs mb-1"><span>{cat}</span><span className="nx-muted">{count}</span></div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(count / maxCat) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border nx-surface p-5 space-y-3">
          <h2 className="font-bold">Summary &amp; Recent Activity</h2>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-3 rounded-xl nx-surface-2"><p className="text-lg font-bold">{reading}</p><p className="nx-muted">Active</p></div>
            <div className="p-3 rounded-xl nx-surface-2"><p className="text-lg font-bold">{audioCount}</p><p className="nx-muted">Audiobooks</p></div>
            <div className="p-3 rounded-xl nx-surface-2"><p className="text-lg font-bold">{avgProgress}%</p><p className="nx-muted">Avg Prog.</p></div>
          </div>
          <p className="text-xs nx-muted pt-2">Reviews written: {reviews.length}</p>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {history.slice(0, 8).map((h) => (
              <div key={h.id} className="flex justify-between text-xs py-1.5 border-b border-white/5">
                <span className="truncate">{h.type === 'listen' ? '🎧' : '📖'} {h.title}</span>
                <span className="nx-muted shrink-0 ml-2">{new Date(h.recordedAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

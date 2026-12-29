import React from 'react';
import {
  Play, Pause, RotateCcw, RotateCw, SkipBack, SkipForward,
  Maximize2, Minimize2, X, Moon, ListMusic, Headphones,
} from 'lucide-react';
import { useAudio } from '../contexts/AudioContext';

const fmt = (sec: number) => {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
};

export const MiniPlayer: React.FC = () => {
  const {
    book, tracks, trackIdx, queue, playing, loading, error,
    currentTime, duration, speed, sleepMinutes, expanded,
    togglePlay, seek, skip, selectTrack, setSpeed, setSleepTimer, setExpanded, closePlayer,
  } = useAudio();

  if (!book) return null;
  const activeTrack = tracks[trackIdx];

  return (
    <>
      {/* Full-Screen Player Overlay */}
      {expanded && (
        <div className="fixed inset-0 z-[80] bg-gradient-to-b from-emerald-950/95 via-[#0b0d11] to-[#0b0d11] backdrop-blur-xl flex flex-col p-6 overflow-y-auto">
          <div className="flex items-center justify-between max-w-5xl w-full mx-auto mb-6">
            <span className="text-xs uppercase tracking-widest text-emerald-400 font-semibold flex items-center gap-1.5">
              <Headphones className="w-4 h-4" /> Human-Narrated Audiobook • {book.provider}
            </span>
            <button onClick={() => setExpanded(false)} className="p-2 rounded-full border border-white/15 hover:bg-white/10 cursor-pointer">
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

          <div className="max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-[320px_1fr] gap-8 items-start flex-1">
            <div className="flex flex-col items-center">
              <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-slate-900 mb-5">
                {book.cover && <img src={book.cover} alt={book.title} className="w-full h-full object-cover" />}
              </div>
              <h2 className="text-xl font-bold text-center font-serif-book">{book.title}</h2>
              <p className="text-sm text-slate-400 text-center mt-1">{book.authors.join(', ')}</p>
              <p className="text-xs text-emerald-400 mt-1">{activeTrack?.title || (loading ? 'Loading chapters…' : '')}</p>

              {/* Full Scrubber */}
              <div className="w-full mt-6">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={(e) => seek(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1">
                  <span>{fmt(currentTime)}</span>
                  <span>{fmt(duration)}</span>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-3 mt-5">
                <button onClick={() => trackIdx > 0 && selectTrack(trackIdx - 1)} className="p-2 hover:bg-white/10 rounded-full cursor-pointer"><SkipBack className="w-5 h-5" /></button>
                <button onClick={() => skip(-15)} className="px-2 py-1 text-xs font-semibold hover:bg-white/10 rounded-lg cursor-pointer">-15s</button>
                <button onClick={togglePlay} className="w-14 h-14 rounded-full bg-emerald-500 text-slate-950 grid place-items-center hover:bg-emerald-400 cursor-pointer shadow-lg shadow-emerald-500/30">
                  {playing ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
                </button>
                <button onClick={() => skip(30)} className="px-2 py-1 text-xs font-semibold hover:bg-white/10 rounded-lg cursor-pointer">+30s</button>
                <button onClick={() => trackIdx < tracks.length - 1 && selectTrack(trackIdx + 1)} className="p-2 hover:bg-white/10 rounded-full cursor-pointer"><SkipForward className="w-5 h-5" /></button>
              </div>

              <div className="flex items-center gap-3 mt-5">
                <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs">
                  {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3].map((s) => <option key={s} value={s} className="bg-slate-900">{s}× speed</option>)}
                </select>
                <select value={sleepMinutes} onChange={(e) => setSleepTimer(Number(e.target.value))} className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs">
                  <option value={0} className="bg-slate-900">Sleep Off</option>
                  {[5, 15, 30, 45, 60].map((m) => <option key={m} value={m} className="bg-slate-900">Sleep {m}m</option>)}
                </select>
              </div>
            </div>

            {/* Chapter List + Queue */}
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4 max-h-[60vh] overflow-y-auto">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                <ListMusic className="w-4 h-4 text-emerald-400" /> Chapters ({tracks.length})
              </h3>
              <div className="space-y-1">
                {tracks.map((tr) => (
                  <button
                    key={tr.index}
                    onClick={() => selectTrack(tr.index, 0)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm flex justify-between gap-2 cursor-pointer ${tr.index === trackIdx ? 'bg-emerald-500/20 text-emerald-300 font-semibold' : 'hover:bg-white/5'}`}
                  >
                    <span className="truncate">{tr.index + 1}. {tr.title}</span>
                    <span className="text-xs opacity-70 shrink-0">{tr.length}</span>
                  </button>
                ))}
              </div>
              {queue.length > 0 && (
                <div className="mt-6 pt-4 border-t border-white/10">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Up Next Queue ({queue.length})</h4>
                  {queue.map((q) => <p key={q.id} className="text-xs py-1 text-slate-300 truncate">• {q.title}</p>)}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Persistent Bottom Mini-Player */}
      <div className="fixed bottom-0 left-0 right-0 z-[60] border-t nx-surface backdrop-blur-xl px-4 py-2.5 shadow-2xl">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-[1fr_1.6fr_1fr] gap-3 items-center">
          <div className="flex items-center gap-3 min-w-0 cursor-pointer" onClick={() => setExpanded(true)}>
            <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-800 shrink-0 border border-white/10">
              {book.cover && <img src={book.cover} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{book.title}</p>
              <p className="text-xs nx-muted truncate">
                {error ? <span className="text-rose-400">{error}</span> : loading ? 'Loading tracks…' : `${activeTrack?.title || ''} • Human-Narrated`}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-2">
              <button onClick={() => trackIdx > 0 && selectTrack(trackIdx - 1)} className="p-1.5 hover:bg-white/10 rounded-full cursor-pointer" title="Previous chapter"><SkipBack className="w-4 h-4" /></button>
              <button onClick={() => skip(-10)} className="p-1 hover:bg-white/10 rounded-md text-[11px] font-semibold cursor-pointer flex items-center" title="Back 10s"><RotateCcw className="w-3.5 h-3.5 mr-0.5" />10</button>
              <button onClick={togglePlay} className="w-9 h-9 rounded-full nx-accent-bg grid place-items-center cursor-pointer" title="Play / Pause">
                {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>
              <button onClick={() => skip(30)} className="p-1 hover:bg-white/10 rounded-md text-[11px] font-semibold cursor-pointer flex items-center" title="Forward 30s">30<RotateCw className="w-3.5 h-3.5 ml-0.5" /></button>
              <button onClick={() => trackIdx < tracks.length - 1 && selectTrack(trackIdx + 1)} className="p-1.5 hover:bg-white/10 rounded-full cursor-pointer" title="Next chapter"><SkipForward className="w-4 h-4" /></button>
            </div>
            <div className="w-full max-w-md flex items-center gap-2 text-[11px] nx-muted">
              <span>{fmt(currentTime)}</span>
              <input type="range" min={0} max={duration || 100} value={currentTime} onChange={(e) => seek(Number(e.target.value))} className="flex-1 accent-emerald-500 h-1" />
              <span>{fmt(duration)}</span>
            </div>
          </div>

          <div className="hidden md:flex items-center justify-end gap-2">
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="px-2 py-1 rounded-lg border nx-surface-2 text-xs cursor-pointer">
              {[0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3].map((s) => <option key={s} value={s}>{s}×</option>)}
            </select>
            <button onClick={() => setSleepTimer(sleepMinutes ? 0 : 30)} className={`p-1.5 rounded-lg border text-xs cursor-pointer flex items-center gap-1 ${sleepMinutes ? 'border-emerald-500 text-emerald-400' : 'nx-surface-2'}`} title="Sleep timer (30m)">
              <Moon className="w-3.5 h-3.5" /> {sleepMinutes ? `${sleepMinutes}m` : ''}
            </button>
            <button onClick={() => setExpanded(true)} className="p-1.5 rounded-lg border nx-surface-2 hover:border-emerald-500 cursor-pointer" title="Full-screen player">
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={closePlayer} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer" title="Close player">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

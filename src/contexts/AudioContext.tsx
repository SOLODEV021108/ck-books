import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { AudioTrack, BookItem } from '../types';
import { fetchAudiobookTracks } from '../lib/providers/internetArchive';
import { useLibrary } from './LibraryContext';

interface AudioCtx {
  book: BookItem | null;
  tracks: AudioTrack[];
  trackIdx: number;
  queue: BookItem[];
  playing: boolean;
  loading: boolean;
  error: string;
  currentTime: number;
  duration: number;
  speed: number;
  sleepMinutes: number;
  expanded: boolean;
  playAudiobook: (book: BookItem) => Promise<void>;
  enqueue: (book: BookItem) => void;
  togglePlay: () => void;
  seek: (sec: number) => void;
  skip: (delta: number) => void;
  selectTrack: (idx: number, startSec?: number) => void;
  setSpeed: (s: number) => void;
  setSleepTimer: (mins: number) => void;
  setExpanded: (v: boolean) => void;
  closePlayer: () => void;
}

const Ctx = createContext<AudioCtx | null>(null);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { listening, setListeningProgress, addOrUpdateBook, addHistory } = useLibrary();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sleepRef = useRef<number | null>(null);

  const [book, setBook] = useState<BookItem | null>(null);
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [trackIdx, setTrackIdx] = useState(0);
  const [queue, setQueue] = useState<BookItem[]>([]);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeedState] = useState(1);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [expanded, setExpanded] = useState(false);

  const ensureAudio = () => {
    if (!audioRef.current) {
      const a = new Audio();
      a.preload = 'metadata';
      audioRef.current = a;
    }
    return audioRef.current;
  };

  useEffect(() => {
    const a = ensureAudio();
    const onTime = () => {
      setCurrentTime(a.currentTime || 0);
      setDuration(a.duration || 0);
      if (book) setListeningProgress({ bookId: book.id, trackIdx, positionSec: a.currentTime, durationSec: a.duration || 0 });
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => {
      if (trackIdx < tracks.length - 1) selectTrack(trackIdx + 1, 0);
      else if (queue.length > 0) {
        const [next, ...rest] = queue;
        setQueue(rest);
        playAudiobook(next);
      } else setPlaying(false);
    };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onTime);
    a.addEventListener('play', onPlay);
    a.addEventListener('pause', onPause);
    a.addEventListener('ended', onEnded);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', onTime);
      a.removeEventListener('play', onPlay);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('ended', onEnded);
    };
  }, [book, trackIdx, tracks, queue]);

  const updateMediaSession = (b: BookItem, tr: AudioTrack) => {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: tr.title,
        artist: b.authors.join(', '),
        album: b.title,
        artwork: b.cover ? [{ src: b.cover, sizes: '256x256', type: 'image/jpeg' }] : [],
      });
      navigator.mediaSession.setActionHandler('play', () => ensureAudio().play());
      navigator.mediaSession.setActionHandler('pause', () => ensureAudio().pause());
      navigator.mediaSession.setActionHandler('seekbackward', () => skip(-15));
      navigator.mediaSession.setActionHandler('seekforward', () => skip(30));
    } catch {}
  };

  const selectTrack = (idx: number, startSec = 0) => {
    const tr = tracks[idx];
    if (!tr || !book) return;
    setTrackIdx(idx);
    const a = ensureAudio();
    a.src = tr.url;
    a.playbackRate = speed;
    a.onloadedmetadata = () => {
      if (startSec > 0 && startSec < a.duration - 2) a.currentTime = startSec;
      setDuration(a.duration || 0);
    };
    updateMediaSession(book, tr);
    a.play().catch(() => {});
  };

  const playAudiobook = async (b: BookItem) => {
    setError('');
    setLoading(true);
    setBook(b);
    addOrUpdateBook(b, 'reading');
    addHistory({ bookId: b.id, title: b.title, type: 'listen', minutes: 1 });
    try {
      const list = await fetchAudiobookTracks(b.archiveId || b.id.replace(/^librivox:/, ''));
      if (!list.length) throw new Error('No MP3 chapters available for this item.');
      setTracks(list);
      const saved = listening[b.id];
      const idx = saved ? Math.min(saved.trackIdx, list.length - 1) : 0;
      const start = saved?.positionSec || 0;
      setTrackIdx(idx);
      const a = ensureAudio();
      a.src = list[idx].url;
      a.playbackRate = speed;
      a.onloadedmetadata = () => {
        if (start > 0 && start < a.duration - 2) a.currentTime = start;
        setDuration(a.duration || 0);
      };
      updateMediaSession(b, list[idx]);
      await a.play().catch(() => {});
    } catch (e: any) {
      setError(e?.message || 'Could not load audiobook.');
    } finally {
      setLoading(false);
    }
  };

  const enqueue = (b: BookItem) => setQueue((prev) => (prev.some((x) => x.id === b.id) ? prev : [...prev, b]));
  const togglePlay = () => {
    const a = ensureAudio();
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };
  const seek = (sec: number) => {
    const a = ensureAudio();
    if (a.duration) a.currentTime = Math.max(0, Math.min(a.duration, sec));
  };
  const skip = (delta: number) => seek((audioRef.current?.currentTime || 0) + delta);
  const setSpeed = (s: number) => {
    setSpeedState(s);
    if (audioRef.current) audioRef.current.playbackRate = s;
  };
  const setSleepTimer = (mins: number) => {
    if (sleepRef.current) window.clearTimeout(sleepRef.current);
    setSleepMinutes(mins);
    if (mins > 0) {
      sleepRef.current = window.setTimeout(() => {
        audioRef.current?.pause();
        setSleepMinutes(0);
      }, mins * 60000);
    }
  };
  const closePlayer = () => {
    audioRef.current?.pause();
    setBook(null);
    setTracks([]);
    setExpanded(false);
  };

  return (
    <Ctx.Provider value={{
      book, tracks, trackIdx, queue, playing, loading, error, currentTime, duration, speed, sleepMinutes, expanded,
      playAudiobook, enqueue, togglePlay, seek, skip, selectTrack, setSpeed, setSleepTimer, setExpanded, closePlayer,
    }}>
      {children}
    </Ctx.Provider>
  );
};

export const useAudio = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAudio must be used inside AudioProvider');
  return ctx;
};

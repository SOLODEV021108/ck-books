# CK BOOKS — Development Status

Updated: 2026-12-29

## Status Legend
- `[x]` Implemented & tested
- `[~]` Implemented — requires external credentials for live verification
- `[ ]` Planned / pending

## Core Architecture
- [x] React + TypeScript + Vite + Tailwind CSS v4 scaffolded
- [x] Spotify-inspired dark-first design system with optional light theme
- [x] HashRouter + `base: './'` for zero-404 GitHub Pages deployment
- [x] PWA manifest, SVG app icon, and service worker offline shell

## Multi-Provider Book Discovery Engine
- [x] Open Library adapter (`search.json`, `sort=new`, covers, ISBN-10/13, borrow access)
- [x] Internet Archive Books adapter (full-text DjVuTXT, PDF/EPUB access links)
- [x] LibriVox Audiobooks via Internet Archive (`metadata` MP3 track streaming)
- [x] Project Gutenberg via Gutendex adapter (with timeout & graceful fallback)
- [x] OpenAlex open-access academic books adapter (CS, AI, Cybersecurity, Science)
- [x] Standard Ebooks catalogue link & metadata integration
- [x] MangaDex metadata adapter (optional CORS proxy support for browser CORS limits)
- [~] Google Books API adapter (requires user/env `VITE_GOOGLE_BOOKS_API_KEY` due to anonymous 429 limits)
- [x] Parallel search, ISBN-based deduplication, caching, rate-limit/timeout handling, and provider health checks

## Kindle-Level eBook Reader
- [x] TXT / plain text / Internet Archive DjVuTXT reader
- [x] Real EPUB rendering via `epub.js` (personal uploads & eligible files)
- [x] Real PDF rendering via `pdfjs-dist` (personal uploads & eligible files)
- [x] Themes (Light, Sepia, Dark, Slate), fonts, size, line height, margins, fullscreen
- [x] Chapter navigation, bookmarks, 4-color highlights, notes, Markdown export
- [x] In-book search, keyboard shortcuts, and live Dictionary lookup (`dictionaryapi.dev`)
- [x] Built-in Web Speech Read-Aloud TTS (clearly labeled as generated speech)

## Audible-Level Audiobook System
- [x] Real LibriVox human-narrated MP3 streaming via Internet Archive
- [x] Play/pause, 10/15/30s skip, 0.5×–3× speed, chapter navigation, sleep timer
- [x] Persistent mini-player, full-screen player modal, playback queue
- [x] Resume position persistence and `navigator.mediaSession` lock-screen controls

## Database, Auth, AI, Admin & Uploads
- [x] Supabase PostgreSQL migration (`supabase/migrations/0001_initial.sql`, 22 tables + RLS)
- [~] Supabase Auth (Email signup/login, password reset, Google OAuth) — wired cleanly; requires user's `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`
- [x] Honest local persistence fallback (`localStorage` + `IndexedDB` for personal EPUB/PDF/TXT files)
- [~] Optional AI Book Assistant (Gemini / OpenAI / Local Ollama) — requires provider key or local Ollama running
- [x] Personal Uploads (EPUB/PDF/TXT) with validation, size limit, IndexedDB storage, delete/manage
- [x] Admin Dashboard (provider health, search analytics, index stats, storage usage, duplicate insights)

## Deployment
- [x] GitHub Actions Pages workflow (`.github/workflows/deploy.yml`)
- [x] `.env.example`, `.gitignore`, `LICENSE`, `README.md`
- [~] GitHub repo push & live Pages publish — awaiting GitHub CLI / account sign-in

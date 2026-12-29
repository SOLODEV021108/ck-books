# CK BOOKS — Global Digital Library, eBook Reader & Audiobook Platform

A full-stack, Spotify-inspired digital reading ecosystem combining **Kindle-level reading (EPUB, PDF, TXT)**, **Audible-level audiobook playback**, **multi-provider global book discovery**, **personal libraries**, **optional Supabase cloud sync**, and an **AI Reading Assistant**.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router (`HashRouter`), Lucide Icons
- **Reading Engines:** `epub.js` (EPUB), `pdfjs-dist` (PDF), structured TXT / Internet Archive DjVuTXT reader
- **Dictionary:** Free Dictionary API (`api.dictionaryapi.dev`)
- **Backend / Database:** Supabase Auth + PostgreSQL (22 normalized tables + RLS in `supabase/migrations/0001_initial.sql`) with honest local persistence fallback (`localStorage` + `IndexedDB`)
- **Deployment:** GitHub Actions → GitHub Pages (`.github/workflows/deploy.yml`)

## Integrated Legitimate Providers
1. **Open Library** — global catalogue, ISBN-10/13, editions, `sort=new` releases, legal lending links (no key required)
2. **Internet Archive Books** — full-text DjVuTXT, PDF & EPUB items (no key required)
3. **LibriVox Audio** — human-narrated public-domain MP3 audiobooks via Internet Archive (no key required)
4. **Project Gutenberg (Gutendex)** — 70,000+ free public-domain eBooks (no key required)
5. **OpenAlex Academic Books** — open-access academic books & monographs (no key required)
6. **Standard Ebooks** — curated links to typeset public-domain EPUB/Kindle editions
7. **MangaDex Metadata** — manga, manhwa & graphic novel metadata (optional CORS proxy supported)
8. **Google Books API** — modern catalogue, ratings & previews (add `VITE_GOOGLE_BOOKS_API_KEY` or paste key in **Settings**)

## Local Setup

```bash
npm install
cp .env.example .env.local   # optional: add Supabase / Google Books keys
npm run dev
```

Build production bundle:

```bash
npm run typecheck
npm run build
npm run preview
```

## Database Setup (Supabase)
1. Create a free Supabase project.
2. Run [`supabase/migrations/0001_initial.sql`](supabase/migrations/0001_initial.sql) in the SQL Editor.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` (or **Settings → Supabase Cloud Sync**).
4. Enable Google OAuth inside Supabase Auth providers if desired.

## GitHub Pages Deployment
1. Push this repository to GitHub as `ck-books`.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Optionally add repository secrets (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GOOGLE_BOOKS_API_KEY`, `VITE_CORS_PROXY_URL`).
4. Every push to `main` automatically builds and deploys via `.github/workflows/deploy.yml`.

## Security & Copyright
- Zero secrets are committed to Git (`.env.example` contains variable names only).
- Private server-side AI keys should live in backend/Edge Functions for multi-user deployments.
- All book availability statuses accurately distinguish free, borrowable, preview, purchase, and metadata-only entries; no DRM bypassing or pirated content is included.

## License
MIT License — see [LICENSE](LICENSE).

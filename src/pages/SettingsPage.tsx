import React from 'react';
import { Settings, KeyRound, Bot, Cloud, Globe } from 'lucide-react';
import type { ProviderId } from '../types';
import { PROVIDERS_META } from '../lib/constants';
import { useSettings } from '../contexts/SettingsContext';

const ALL_PROVIDERS: ProviderId[] = ['applebooks', 'openlibrary', 'archive', 'librivox', 'gutendex', 'openalex', 'crossref', 'standardebooks', 'mangadex', 'google'];

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, toggleProvider } = useSettings();

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2"><Settings className="w-7 h-7 text-emerald-400" /> Settings &amp; Integrations</h1>
        <p className="text-sm nx-muted mt-1">All personal keys entered here are saved strictly in browser <code>localStorage</code> and never committed to GitHub. For production multi-user apps, store private keys server-side via Supabase Edge Functions.</p>
      </div>

      {/* Providers Enable/Disable */}
      <section className="rounded-2xl border nx-surface p-5 space-y-4">
        <h2 className="font-bold flex items-center gap-2"><Globe className="w-4 h-4 text-emerald-400" /> Book &amp; Audiobook Providers</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ALL_PROVIDERS.map((id) => {
            const meta = PROVIDERS_META[id];
            const on = settings.enabledProviders.includes(id);
            return (
              <div key={id} className="p-3.5 rounded-xl border nx-surface-2 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{meta.name} {meta.requiresKey && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 ml-1">API Key</span>}</p>
                  <p className="text-xs nx-muted mt-0.5">{meta.desc}</p>
                  {meta.docsUrl && <a href={meta.docsUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] text-emerald-400 hover:underline mt-1 inline-block">Official API Docs ↗</a>}
                </div>
                <input type="checkbox" checked={on} onChange={() => toggleProvider(id)} className="w-4 h-4 accent-emerald-500 mt-1 cursor-pointer" />
              </div>
            );
          })}
        </div>
      </section>

      {/* Third-Party API Keys */}
      <section className="rounded-2xl border nx-surface p-5 space-y-4">
        <h2 className="font-bold flex items-center gap-2"><KeyRound className="w-4 h-4 text-emerald-400" /> Third-Party API Keys &amp; Optional CORS Proxy</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs">
            <span className="font-semibold flex justify-between">
              <span>Google Books API Key</span>
              <a href="https://console.cloud.google.com/apis/library/books.googleapis.com" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Get Free Key ↗</a>
            </span>
            <input type="password" value={settings.googleBooksKey} onChange={(e) => updateSettings({ googleBooksKey: e.target.value })} placeholder="AIzaSy…" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold flex justify-between">
              <span>NYT Books API Key (Bestsellers)</span>
              <a href="https://developer.nytimes.com/apis" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Get Free Key ↗</a>
            </span>
            <input type="password" value={settings.nytBooksKey} onChange={(e) => updateSettings({ nytBooksKey: e.target.value })} placeholder="Paste NYT Books key…" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold flex justify-between">
              <span>ISBNdb API Key (ISBN Metadata)</span>
              <a href="https://isbndb.com/apidocs/v2" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Docs ↗</a>
            </span>
            <input type="password" value={settings.isbndbKey} onChange={(e) => updateSettings({ isbndbKey: e.target.value })} placeholder="Optional ISBNdb key…" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold">Optional CORS Proxy URL (e.g. MangaDex)</span>
            <input type="url" value={settings.corsProxyUrl} onChange={(e) => updateSettings({ corsProxyUrl: e.target.value })} placeholder="https://your-worker.workers.dev/?url=" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          </label>
        </div>
        <div className="pt-2 border-t border-white/10 text-xs nx-muted flex flex-wrap gap-3">
          <span>Additional Global Book API Docs:</span>
          <a href="https://developer.oclc.org/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">WorldCat / OCLC ↗</a>
          <a href="https://directory.doabooks.org/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">DOAB Open Access ↗</a>
          <a href="https://librivox.org/api/info" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">LibriVox API ↗</a>
          <a href="https://dictionaryapi.dev/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Free Dictionary API ↗</a>
          <a href="https://api.mangadex.org/docs/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">MangaDex API ↗</a>
        </div>
      </section>

      {/* AI Assistant */}
      <section className="rounded-2xl border nx-surface p-5 space-y-4">
        <h2 className="font-bold flex items-center gap-2"><Bot className="w-4 h-4 text-emerald-400" /> AI Book Assistant (Optional)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs">
            <span className="font-semibold">Provider</span>
            <select value={settings.aiProvider} onChange={(e) => updateSettings({ aiProvider: e.target.value as any })} className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm">
              <option value="ollama">Local Ollama (Free, Offline, Your RTX 5060)</option>
              <option value="gemini">Google Gemini API</option>
              <option value="openai">OpenAI API</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold">Model Name (optional override)</span>
            <input value={settings.aiModel} onChange={(e) => updateSettings({ aiModel: e.target.value })} placeholder={settings.aiProvider === 'ollama' ? 'huihui_ai/qwen3.5-abliterated:9b' : settings.aiProvider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'} className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          </label>
          {settings.aiProvider === 'ollama' ? (
            <label className="space-y-1 text-xs md:col-span-2">
              <span className="font-semibold">Ollama Endpoint</span>
              <input value={settings.ollamaUrl} onChange={(e) => updateSettings({ ollamaUrl: e.target.value })} className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
            </label>
          ) : (
            <label className="space-y-1 text-xs md:col-span-2">
              <span className="font-semibold">{settings.aiProvider === 'gemini' ? 'Gemini API Key' : 'OpenAI API Key'}</span>
              <input type="password" value={settings.aiApiKey} onChange={(e) => updateSettings({ aiApiKey: e.target.value })} placeholder="Paste API key…" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
            </label>
          )}
        </div>
      </section>

      {/* Supabase Cloud Sync */}
      <section className="rounded-2xl border nx-surface p-5 space-y-4">
        <h2 className="font-bold flex items-center gap-2"><Cloud className="w-4 h-4 text-emerald-400" /> Supabase Cloud Sync &amp; Auth</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs">
            <span className="font-semibold">Supabase Project URL</span>
            <input value={settings.supabaseUrl} onChange={(e) => updateSettings({ supabaseUrl: e.target.value })} placeholder="https://xxxx.supabase.co" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold">Supabase Anon Public Key</span>
            <input type="password" value={settings.supabaseAnonKey} onChange={(e) => updateSettings({ supabaseAnonKey: e.target.value })} placeholder="eyJhbGciOi..." className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          </label>
        </div>
      </section>
    </div>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { Settings, KeyRound, Bot, Cloud, Globe, Lock, Shield } from 'lucide-react';
import type { ProviderId } from '../types';
import { PROVIDERS_META } from '../lib/constants';
import { useSettings } from '../contexts/SettingsContext';
import { useAuth } from '../contexts/AuthContext';

const ALL_PROVIDERS: ProviderId[] = [
  'applebooks', 'openlibrary', 'archive', 'librivox', 'gutendex',
  'openalex', 'crossref', 'standardebooks', 'mangadex', 'google',
];

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, toggleProvider } = useSettings();
  const { isAdmin } = useAuth();

  // Guest accounts CANNOT see or edit ANY API keys!
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-14 rounded-3xl border nx-surface p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-400 grid place-items-center">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold">Admin Access Required</h1>
        <p className="text-sm nx-muted leading-relaxed">
          You are currently browsing as a <strong>Guest</strong>. API keys, AI credentials, and provider settings are hidden and restricted strictly to the <strong>Admin</strong> account.
        </p>
        <Link
          to="/profile"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-black text-sm font-semibold hover:bg-white/90"
        >
          <Shield className="w-4 h-4" /> Sign In as Admin
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Settings className="w-7 h-7" /> Admin Keys &amp; Integrations
        </h1>
        <p className="text-sm nx-muted mt-1">
          Visible only to <strong>Admin</strong>. Keys stay hidden from Guests and are never committed to GitHub. For full server-side secrecy on public deployments, deploy <code>supabase/functions/ai-proxy</code> and enter only the proxy URL below.
        </p>
      </div>

      {/* AI Assistant — Gemini, NVIDIA NIM, OpenAI, Local Ollama */}
      <section className="rounded-3xl border nx-surface p-6 space-y-4">
        <h2 className="font-bold flex items-center gap-2"><Bot className="w-4 h-4" /> AI Assistant (Gemini &amp; NVIDIA NIM)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs">
            <span className="font-semibold">AI Provider</span>
            <select value={settings.aiProvider} onChange={(e) => updateSettings({ aiProvider: e.target.value as any })} className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm">
              <option value="nvidia">NVIDIA NIM (Primary — Llama 3.3 70B / Nemotron)</option>
              <option value="gemini">Google Gemini (gemini-2.0-flash)</option>
              <option value="openai">OpenAI (gpt-4o-mini)</option>
              <option value="ollama">Local Ollama (Offline RTX 5060)</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold">Model Name (optional override)</span>
            <input
              value={settings.aiModel}
              onChange={(e) => updateSettings({ aiModel: e.target.value })}
              placeholder={
                settings.aiProvider === 'gemini' ? 'gemini-2.0-flash' :
                settings.aiProvider === 'nvidia' ? 'meta/llama-3.3-70b-instruct' :
                settings.aiProvider === 'openai' ? 'gpt-4o-mini' :
                'huihui_ai/qwen3.5-abliterated:9b'
              }
              className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-white/50"
            />
          </label>
          <label className="space-y-1 text-xs md:col-span-2">
            <span className="font-semibold">Secure Server-Side AI Proxy URL (Recommended — keeps ALL keys 100% secret!)</span>
            <input
              type="url"
              value={settings.aiProxyUrl}
              onChange={(e) => updateSettings({ aiProxyUrl: e.target.value })}
              placeholder="https://<project>.supabase.co/functions/v1/ai-proxy"
              className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-white/50"
            />
          </label>
          {settings.aiProvider === 'ollama' ? (
            <label className="space-y-1 text-xs md:col-span-2">
              <span className="font-semibold">Local Ollama Endpoint</span>
              <input value={settings.ollamaUrl} onChange={(e) => updateSettings({ ollamaUrl: e.target.value })} className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none" />
            </label>
          ) : (
            <label className="space-y-1 text-xs md:col-span-2">
              <span className="font-semibold flex justify-between">
                <span>{settings.aiProvider === 'gemini' ? 'Gemini API Key (leave blank if using Proxy)' : settings.aiProvider === 'nvidia' ? 'NVIDIA API Key (leave blank if using Proxy)' : 'OpenAI API Key'}</span>
                <a
                  href={settings.aiProvider === 'gemini' ? 'https://aistudio.google.com/apikey' : settings.aiProvider === 'nvidia' ? 'https://build.nvidia.com/' : 'https://platform.openai.com/api-keys'}
                  target="_blank" rel="noopener noreferrer" className="underline opacity-80"
                >
                  Get Key ↗
                </a>
              </span>
              <input type="password" value={settings.aiApiKey} onChange={(e) => updateSettings({ aiApiKey: e.target.value })} placeholder="Stored only in Admin browser (or leave empty when using Proxy)" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-white/50" />
            </label>
          )}
        </div>
      </section>

      {/* Third-Party Book API Keys */}
      <section className="rounded-3xl border nx-surface p-6 space-y-4">
        <h2 className="font-bold flex items-center gap-2"><KeyRound className="w-4 h-4" /> Book Catalogue API Keys</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs">
            <span className="font-semibold flex justify-between"><span>Google Books API Key</span><a href="https://console.cloud.google.com/apis/library/books.googleapis.com" target="_blank" rel="noopener noreferrer" className="underline opacity-80">Get Key ↗</a></span>
            <input type="password" value={settings.googleBooksKey} onChange={(e) => updateSettings({ googleBooksKey: e.target.value })} placeholder="AIzaSy…" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold flex justify-between"><span>NYT Books API Key</span><a href="https://developer.nytimes.com/apis" target="_blank" rel="noopener noreferrer" className="underline opacity-80">Get Key ↗</a></span>
            <input type="password" value={settings.nytBooksKey} onChange={(e) => updateSettings({ nytBooksKey: e.target.value })} placeholder="NYT Bestsellers key…" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold flex justify-between"><span>ISBNdb API Key</span><a href="https://isbndb.com/apidocs/v2" target="_blank" rel="noopener noreferrer" className="underline opacity-80">Docs ↗</a></span>
            <input type="password" value={settings.isbndbKey} onChange={(e) => updateSettings({ isbndbKey: e.target.value })} placeholder="Optional ISBNdb key…" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold">Optional CORS Proxy URL</span>
            <input type="url" value={settings.corsProxyUrl} onChange={(e) => updateSettings({ corsProxyUrl: e.target.value })} placeholder="https://your-worker.workers.dev/?url=" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none" />
          </label>
        </div>
      </section>

      {/* Providers Enable/Disable */}
      <section className="rounded-3xl border nx-surface p-6 space-y-4">
        <h2 className="font-bold flex items-center gap-2"><Globe className="w-4 h-4" /> Connected Providers ({ALL_PROVIDERS.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ALL_PROVIDERS.map((id) => {
            const meta = PROVIDERS_META[id];
            const on = settings.enabledProviders.includes(id);
            return (
              <div key={id} className="p-3.5 rounded-2xl border nx-surface-2 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{meta.name}</p>
                  <p className="text-xs nx-muted mt-0.5">{meta.desc}</p>
                </div>
                <input type="checkbox" checked={on} onChange={() => toggleProvider(id)} className="w-4 h-4 accent-white mt-1 cursor-pointer" />
              </div>
            );
          })}
        </div>
      </section>

      {/* Supabase Cloud Sync */}
      <section className="rounded-3xl border nx-surface p-6 space-y-4">
        <h2 className="font-bold flex items-center gap-2"><Cloud className="w-4 h-4" /> Supabase Cloud Sync &amp; Auth</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs">
            <span className="font-semibold">Supabase Project URL</span>
            <input value={settings.supabaseUrl} onChange={(e) => updateSettings({ supabaseUrl: e.target.value })} placeholder="https://xxxx.supabase.co" className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold">Supabase Anon Public Key</span>
            <input type="password" value={settings.supabaseAnonKey} onChange={(e) => updateSettings({ supabaseAnonKey: e.target.value })} placeholder="eyJhbGciOi..." className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none" />
          </label>
        </div>
      </section>
    </div>
  );
};

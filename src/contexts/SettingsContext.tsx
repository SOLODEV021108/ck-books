import React, { createContext, useContext, useEffect, useState } from 'react';
import type { AppSettings, ProviderId } from '../types';
import { readJSON, writeJSON } from '../lib/storage';

const DEFAULT_SETTINGS: AppSettings = {
  appTheme: 'dark',
  enabledProviders: ['applebooks', 'openlibrary', 'archive', 'librivox', 'gutendex', 'openalex', 'crossref', 'standardebooks', 'google', 'mangadex'],
  googleBooksKey: '',
  nytBooksKey: '',
  isbndbKey: '',
  corsProxyUrl: import.meta.env.VITE_CORS_PROXY_URL || '',
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  aiProvider: (import.meta.env.VITE_DEFAULT_AI_PROVIDER as 'nvidia' | 'gemini' | 'openai' | 'ollama') || 'nvidia',
  aiApiKey: '',
  aiModel: 'meta/llama-3.3-70b-instruct',
  aiProxyUrl: import.meta.env.VITE_AI_PROXY_URL || '',
  ollamaUrl: import.meta.env.VITE_OLLAMA_BASE_URL || 'http://127.0.0.1:11434',
  reader: {
    theme: 'sepia',
    customBg: '#f4efe6',
    customText: '#1e1b18',
    font: 'lora',
    fontSize: 19,
    lineHeight: 1.8,
    marginPx: 32,
    maxWidth: 760,
  },
};

interface SettingsCtx {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateReader: (patch: Partial<AppSettings['reader']>) => void;
  toggleProvider: (id: ProviderId) => void;
  toggleTheme: () => void;
}

const Ctx = createContext<SettingsCtx | null>(null);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = readJSON<Partial<AppSettings>>('nexus_settings_v1', {});
    return { ...DEFAULT_SETTINGS, ...saved, reader: { ...DEFAULT_SETTINGS.reader, ...(saved.reader || {}) } };
  });

  useEffect(() => {
    writeJSON('nexus_settings_v1', settings);
    document.documentElement.classList.toggle('light', settings.appTheme === 'light');
    document.documentElement.classList.toggle('dark', settings.appTheme !== 'light');
  }, [settings]);

  const updateSettings = (patch: Partial<AppSettings>) => setSettings((prev) => ({ ...prev, ...patch }));
  const updateReader = (patch: Partial<AppSettings['reader']>) =>
    setSettings((prev) => ({ ...prev, reader: { ...prev.reader, ...patch } }));
  const toggleProvider = (id: ProviderId) =>
    setSettings((prev) => {
      const has = prev.enabledProviders.includes(id);
      return {
        ...prev,
        enabledProviders: has ? prev.enabledProviders.filter((p) => p !== id) : [...prev.enabledProviders, id],
      };
    });
  const toggleTheme = () => updateSettings({ appTheme: settings.appTheme === 'dark' ? 'light' : 'dark' });

  return <Ctx.Provider value={{ settings, updateSettings, updateReader, toggleProvider, toggleTheme }}>{children}</Ctx.Provider>;
};

export const useSettings = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
};

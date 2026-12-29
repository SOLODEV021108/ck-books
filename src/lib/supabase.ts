import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseConfig(overrideUrl?: string, overrideAnon?: string) {
  const url = (overrideUrl || import.meta.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (overrideAnon || import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  return { url, anonKey, configured: Boolean(url && anonKey) };
}

export function getSupabaseClient(overrideUrl?: string, overrideAnon?: string): SupabaseClient | null {
  const { url, anonKey, configured } = getSupabaseConfig(overrideUrl, overrideAnon);
  if (!configured) return null;
  const sig = `${url}|${anonKey}`;
  if (cachedClient && cachedKey === sig) return cachedClient;
  cachedClient = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  cachedKey = sig;
  return cachedClient;
}

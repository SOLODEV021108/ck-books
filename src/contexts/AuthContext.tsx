import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient, getSupabaseConfig } from '../lib/supabase';
import { useSettings } from './SettingsContext';

interface AuthCtx {
  user: User | null;
  configured: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings } = useSettings();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const cfg = getSupabaseConfig(settings.supabaseUrl, settings.supabaseAnonKey);

  useEffect(() => {
    const client = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);
    if (!client) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    client.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null);
      setLoading(false);
    });
    const { data: sub } = client.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user || null);
    });
    return () => sub.subscription.unsubscribe();
  }, [settings.supabaseUrl, settings.supabaseAnonKey]);

  const requireClient = () => {
    const client = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);
    if (!client) throw new Error('Supabase is not configured yet. Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in Settings → Cloud Sync.');
    return client;
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await requireClient().auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const { error } = await requireClient().auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) throw error;
  };

  const signInWithGoogle = async () => {
    const { error } = await requireClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname },
    });
    if (error) throw error;
  };

  const resetPassword = async (email: string) => {
    const { error } = await requireClient().auth.resetPasswordForEmail(email);
    if (error) throw error;
  };

  const signOut = async () => {
    const client = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);
    if (client) await client.auth.signOut();
    setUser(null);
  };

  return (
    <Ctx.Provider value={{ user, configured: cfg.configured, loading, signIn, signUp, signInWithGoogle, resetPassword, signOut }}>
      {children}
    </Ctx.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

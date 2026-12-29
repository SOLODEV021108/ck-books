import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient, getSupabaseConfig } from '../lib/supabase';
import { useSettings } from './SettingsContext';

export type AccountRole = 'guest' | 'admin';

const ADMIN_ID_KEY = 'ckbooks_admin_id_sha256';
const ADMIN_HASH_KEY = 'ckbooks_admin_pass_sha256';
const ROLE_KEY = 'ckbooks_active_role';

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface AuthCtx {
  user: User | null;
  role: AccountRole;
  isAdmin: boolean;
  hasLocalAdmin: boolean;
  configured: boolean;
  loading: boolean;
  setupLocalAdmin: (adminId: string, passcode: string) => Promise<void>;
  loginLocalAdmin: (adminId: string, passcode: string) => Promise<boolean>;
  continueAsGuest: () => void;
  lockAdmin: () => void;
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
  const [hasLocalAdmin, setHasLocalAdmin] = useState<boolean>(() => Boolean(localStorage.getItem(ADMIN_HASH_KEY)));
  const [localRole, setLocalRole] = useState<AccountRole>(() => (sessionStorage.getItem(ROLE_KEY) === 'admin' ? 'admin' : 'guest'));
  const [supabaseIsAdmin, setSupabaseIsAdmin] = useState(false);

  const cfg = getSupabaseConfig(settings.supabaseUrl, settings.supabaseAnonKey);

  useEffect(() => {
    const client = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);
    if (!client) {
      setUser(null);
      setSupabaseIsAdmin(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    const checkProfileRole = async (uid?: string) => {
      if (!uid) { setSupabaseIsAdmin(false); return; }
      try {
        const { data } = await client.from('profiles').select('role').eq('id', uid).maybeSingle();
        setSupabaseIsAdmin(data?.role === 'admin');
      } catch {
        setSupabaseIsAdmin(false);
      }
    };
    client.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null);
      checkProfileRole(data.session?.user?.id);
      setLoading(false);
    });
    const { data: sub } = client.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user || null);
      checkProfileRole(session?.user?.id);
    });
    return () => sub.subscription.unsubscribe();
  }, [settings.supabaseUrl, settings.supabaseAnonKey]);

  const isAdmin = cfg.configured ? supabaseIsAdmin : localRole === 'admin';
  const role: AccountRole = isAdmin ? 'admin' : 'guest';

  const setupLocalAdmin = async (adminId: string, passcode: string) => {
    if (adminId.trim().length < 3) throw new Error('Admin ID must be at least 3 characters.');
    if (passcode.trim().length < 6) throw new Error('Passcode must be at least 6 characters.');
    localStorage.setItem(ADMIN_ID_KEY, await sha256Hex(adminId.trim()));
    localStorage.setItem(ADMIN_HASH_KEY, await sha256Hex(passcode.trim()));
    setHasLocalAdmin(true);
    sessionStorage.setItem(ROLE_KEY, 'admin');
    setLocalRole('admin');
  };

  const loginLocalAdmin = async (adminId: string, passcode: string): Promise<boolean> => {
    const savedPass = localStorage.getItem(ADMIN_HASH_KEY);
    const savedId = localStorage.getItem(ADMIN_ID_KEY);
    if (!savedPass) return false;
    const passOk = (await sha256Hex(passcode.trim())) === savedPass;
    const idOk = !savedId || (await sha256Hex(adminId.trim())) === savedId;
    if (passOk && idOk) {
      sessionStorage.setItem(ROLE_KEY, 'admin');
      setLocalRole('admin');
      return true;
    }
    return false;
  };

  const continueAsGuest = () => {
    sessionStorage.setItem(ROLE_KEY, 'guest');
    setLocalRole('guest');
  };

  const lockAdmin = () => {
    sessionStorage.removeItem(ROLE_KEY);
    setLocalRole('guest');
  };

  const requireClient = () => {
    const client = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);
    if (!client) throw new Error('Supabase is not configured yet. Admin can connect Supabase in Settings.');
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
    setSupabaseIsAdmin(false);
    lockAdmin();
  };

  return (
    <Ctx.Provider
      value={{
        user,
        role,
        isAdmin,
        hasLocalAdmin,
        configured: cfg.configured,
        loading,
        setupLocalAdmin,
        loginLocalAdmin,
        continueAsGuest,
        lockAdmin,
        signIn,
        signUp,
        signInWithGoogle,
        resetPassword,
        signOut,
      }}
    >
      {children}
    </Ctx.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

import React, { useState } from 'react';
import { Shield, Eye, Lock, LogOut, Cloud, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

export const ProfilePage: React.FC = () => {
  const {
    user, isAdmin, hasLocalAdmin, configured,
    setupLocalAdmin, loginLocalAdmin, continueAsGuest, lockAdmin,
    signIn, signUp, signInWithGoogle, resetPassword, signOut,
  } = useAuth();

  const [passcode, setPasscode] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [adminMsg, setAdminMsg] = useState('');
  const [adminErr, setAdminErr] = useState('');

  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleLocalAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg('');
    setAdminErr('');
    try {
      if (!hasLocalAdmin) {
        if (passcode !== confirmPass) {
          setAdminErr('Passcodes do not match.');
          return;
        }
        await setupLocalAdmin(passcode);
        setPasscode('');
        setConfirmPass('');
        setAdminMsg('Admin passcode saved securely (SHA-256 hash). You are now signed in as Admin.');
      } else {
        const ok = await loginLocalAdmin(passcode);
        if (!ok) {
          setAdminErr('Incorrect Admin passcode.');
          return;
        }
        setPasscode('');
        setAdminMsg('Signed in as Admin. You can now view and manage API keys.');
      }
    } catch (e: any) {
      setAdminErr(e?.message || 'Failed.');
    }
  };

  const handleCloudSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      if (mode === 'login') { await signIn(email, password); setMsg('Signed in!'); }
      else if (mode === 'signup') { await signUp(email, password, fullName); setMsg('Account created! Check email.'); }
      else { await resetPassword(email); setMsg('Reset email sent.'); }
    } catch (e: any) {
      setErr(e?.message || 'Auth error.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Accounts &amp; Access</h1>
        <p className="text-sm nx-muted mt-1">
          Choose between <strong>Guest</strong> (browse &amp; read all books only) and <strong>Admin</strong> (view &amp; manage API keys, AI &amp; system monitor).
        </p>
      </div>

      {/* Active Role Banner */}
      <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${
        isAdmin ? 'border-emerald-500/40 bg-emerald-500/10' : 'nx-surface'
      }`}>
        <div className="flex items-center gap-3">
          {isAdmin ? <Shield className="w-6 h-6 text-emerald-400" /> : <Eye className="w-6 h-6 nx-muted" />}
          <div>
            <p className="font-semibold text-sm">
              Current Session: <span className={isAdmin ? 'text-emerald-400' : ''}>{isAdmin ? 'Admin Account' : 'Guest Account'}</span>
            </p>
            <p className="text-xs nx-muted">
              {isAdmin
                ? 'Full access to API keys, Gemini / NVIDIA AI settings, providers, and Admin Monitor.'
                : 'Read-only browsing: you can view, search, read, and listen to books. API keys are hidden.'}
            </p>
          </div>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Link to="/settings" className="px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-semibold">Manage API Keys</Link>
            <button onClick={lockAdmin} className="px-3.5 py-1.5 rounded-full border border-white/20 text-xs font-semibold cursor-pointer hover:bg-white/10">
              Switch to Guest
            </button>
          </div>
        )}
      </div>

      {/* Two-Account Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. GUEST ACCOUNT */}
        <section className="rounded-3xl border nx-surface p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-white/10 grid place-items-center">
              <Eye className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold">Guest Account</h2>
            <p className="text-xs nx-muted leading-relaxed">
              Instant access for readers. Explore all books, full descriptions, audiobooks, Kindle reader, and personal reading lists—<strong>zero access to API keys or Admin settings</strong>.
            </p>
            <ul className="text-xs space-y-1.5 pt-2 nx-muted">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Search &amp; browse every connected catalogue</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Open &amp; read EPUB / PDF / TXT + Audiobooks</li>
              <li className="flex items-center gap-2"><Lock className="w-3.5 h-3.5 text-amber-400" /> Cannot view or change API keys</li>
            </ul>
          </div>
          <button
            onClick={continueAsGuest}
            className="w-full py-2.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 text-sm font-semibold cursor-pointer"
          >
            {isAdmin ? 'Switch to Guest Mode' : 'Active — Continue Reading as Guest'}
          </button>
        </section>

        {/* 2. ADMIN ACCOUNT */}
        <section className="rounded-3xl border border-emerald-500/30 bg-emerald-950/15 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 grid place-items-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Admin Account</h2>
              <p className="text-[11px] nx-muted">{hasLocalAdmin ? 'Unlock with your private passcode' : 'First-time setup: create Admin passcode'}</p>
            </div>
          </div>

          <p className="text-[11.5px] nx-muted leading-relaxed">
            No password is hardcoded in GitHub. Your passcode is hashed locally with SHA-256. For multi-user cloud security, store secret AI keys in Supabase Edge Function secrets.
          </p>

          <form onSubmit={handleLocalAdmin} className="space-y-2.5">
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={hasLocalAdmin ? 'Enter Admin passcode…' : 'Create Admin passcode (min 6 chars)…'}
              minLength={6}
              required
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-400"
            />
            {!hasLocalAdmin && (
              <input
                type="password"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Confirm Admin passcode…"
                minLength={6}
                required
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-400"
              />
            )}
            {adminErr && <p className="text-xs text-rose-400">{adminErr}</p>}
            {adminMsg && <p className="text-xs text-emerald-400">{adminMsg}</p>}
            <button type="submit" className="w-full py-2.5 rounded-full bg-white text-black text-sm font-semibold hover:bg-white/90 cursor-pointer">
              {hasLocalAdmin ? 'Unlock Admin Account' : 'Set Admin Passcode & Sign In'}
            </button>
          </form>
        </section>
      </div>

      {/* Optional Supabase Cloud Auth */}
      <section className="rounded-3xl border nx-surface p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Cloud className="w-5 h-5 nx-muted" />
          <div>
            <h2 className="font-bold text-base">Cloud Sync (Optional Supabase Auth)</h2>
            <p className="text-xs nx-muted">{configured ? 'Connected — sign in to sync across devices.' : 'Not connected yet — Admin can add Supabase URL & anon key in Settings.'}</p>
          </div>
        </div>

        {user ? (
          <div className="flex items-center justify-between pt-2">
            <div className="text-sm">
              <p className="font-semibold">{user.user_metadata?.full_name || user.email}</p>
              <p className="text-xs nx-muted">{user.email}</p>
            </div>
            <button onClick={signOut} className="px-4 py-2 rounded-full border border-rose-500/40 text-rose-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleCloudSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {mode === 'signup' && (
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" required className="rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none" />
            )}
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required className="rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none" />
            {mode !== 'reset' && (
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required minLength={6} className="rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none" />
            )}
            <button type="submit" disabled={!configured} className="rounded-xl bg-white/10 border border-white/15 px-4 py-2 text-xs font-semibold disabled:opacity-40 cursor-pointer">
              {mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Reset'}
            </button>
            {configured && (
              <button type="button" onClick={() => signInWithGoogle().catch((e) => setErr(e.message))} className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold cursor-pointer">
                Google OAuth
              </button>
            )}
            <div className="flex gap-2 text-[11px] nx-muted items-center">
              <button type="button" onClick={() => setMode('login')} className="hover:underline cursor-pointer">Login</button>·
              <button type="button" onClick={() => setMode('signup')} className="hover:underline cursor-pointer">Signup</button>·
              <button type="button" onClick={() => setMode('reset')} className="hover:underline cursor-pointer">Reset</button>
            </div>
            {err && <p className="text-xs text-rose-400 md:col-span-3">{err}</p>}
            {msg && <p className="text-xs text-emerald-400 md:col-span-3">{msg}</p>}
          </form>
        )}
      </section>
    </div>
  );
};

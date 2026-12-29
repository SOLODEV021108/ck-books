import React, { useState } from 'react';
import { User, LogOut, Cloud, HardDrive } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

export const ProfilePage: React.FC = () => {
  const { user, configured, signIn, signUp, signInWithGoogle, resetPassword, signOut } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      if (mode === 'login') { await signIn(email, password); setMsg('Signed in successfully!'); }
      else if (mode === 'signup') { await signUp(email, password, fullName); setMsg('Account created! Check your email to confirm.'); }
      else { await resetPassword(email); setMsg('Password reset link sent!'); }
    } catch (e: any) {
      setErr(e?.message || 'Authentication failed.');
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2"><User className="w-7 h-7 text-emerald-400" /> Profile &amp; Account</h1>
        <p className="text-sm nx-muted mt-1">Cross-device sync via Supabase Auth with PostgreSQL Row Level Security.</p>
      </div>

      <div className={`p-4 rounded-2xl border flex items-center gap-3 text-xs ${configured ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-200'}`}>
        {configured ? <Cloud className="w-5 h-5 shrink-0" /> : <HardDrive className="w-5 h-5 shrink-0" />}
        <div>
          <p className="font-semibold">{configured ? 'Supabase Cloud Sync Connected' : 'Running in Private Local Mode'}</p>
          <p className="opacity-85">
            {configured
              ? 'Sign in below to sync your shelves, reading progress, highlights & listening history across devices.'
              : <>Your library and uploads are saved locally in your browser. To enable cloud accounts &amp; Google OAuth, add your Supabase URL &amp; anon key in <Link to="/settings" className="underline font-semibold">Settings</Link>.</>}
          </p>
        </div>
      </div>

      {user ? (
        <div className="rounded-2xl border nx-surface p-6 space-y-4">
          <div>
            <p className="text-lg font-bold">{user.user_metadata?.full_name || user.email}</p>
            <p className="text-xs nx-muted">{user.email}</p>
          </div>
          <button onClick={signOut} className="px-4 py-2 rounded-xl border border-rose-500/40 text-rose-400 text-sm font-semibold flex items-center gap-2 cursor-pointer hover:bg-rose-500/10">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-2xl border nx-surface p-6 space-y-4">
          <div className="flex gap-2">
            {(['login', 'signup', 'reset'] as const).map((m) => (
              <button type="button" key={m} onClick={() => setMode(m)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${mode === m ? 'nx-accent-bg' : 'nx-surface-2'}`}>
                {m === 'login' ? 'Sign In' : m === 'signup' ? 'Create Account' : 'Reset Password'}
              </button>
            ))}
          </div>

          {mode === 'signup' && (
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" required className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          )}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" required className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          {mode !== 'reset' && (
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required minLength={6} className="w-full rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          )}

          {err && <p className="text-xs text-rose-400">{err}</p>}
          {msg && <p className="text-xs text-emerald-400">{msg}</p>}

          <button type="submit" disabled={!configured} className="w-full py-2.5 rounded-xl nx-accent-bg font-bold text-sm cursor-pointer disabled:opacity-40">
            {mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
          </button>

          <button
            type="button"
            disabled={!configured}
            onClick={() => signInWithGoogle().catch((e) => setErr(e.message))}
            className="w-full py-2.5 rounded-xl border nx-surface-2 font-semibold text-sm hover:border-emerald-500 cursor-pointer disabled:opacity-40"
          >
            Continue with Google OAuth
          </button>
        </form>
      )}
    </div>
  );
};

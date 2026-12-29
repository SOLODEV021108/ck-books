import React, { useState } from 'react';
import { Shield, LogOut, CheckCircle2, Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

export const ProfilePage: React.FC = () => {
  const {
    user, isAdmin, hasLocalAdmin, configured,
    setupLocalAdmin, loginLocalAdmin, lockAdmin,
    signInWithGoogle, signOut,
  } = useAuth();

  const [adminId, setAdminId] = useState('');
  const [passcode, setPasscode] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [adminMsg, setAdminMsg] = useState('');
  const [adminErr, setAdminErr] = useState('');
  const [oauthErr, setOauthErr] = useState('');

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
        await setupLocalAdmin(adminId, passcode);
        setAdminId('');
        setPasscode('');
        setConfirmPass('');
        setAdminMsg('Admin ID & passcode saved securely (SHA-256 hash). Signed in as Admin.');
      } else {
        const ok = await loginLocalAdmin(adminId, passcode);
        if (!ok) {
          setAdminErr('Incorrect Admin ID or passcode.');
          return;
        }
        setAdminId('');
        setPasscode('');
        setAdminMsg('Signed in as Admin. You can now manage NVIDIA & Gemini API keys.');
      }
    } catch (e: any) {
      setAdminErr(e?.message || 'Failed.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Sign In</h1>
        <p className="text-sm nx-muted mt-1">
          Readers sign in with their <strong>Google account</strong>. Only the single <strong>Admin account</strong> can view or edit API keys.
        </p>
      </div>

      {/* Active Session Banner */}
      {(isAdmin || user) && (
        <div className="p-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {isAdmin ? <Shield className="w-6 h-6 text-emerald-400" /> : <CheckCircle2 className="w-6 h-6 text-emerald-400" />}
            <div>
              <p className="font-semibold text-sm">
                {isAdmin ? 'Admin Account Active' : `Signed in as ${user?.user_metadata?.full_name || user?.email}`}
              </p>
              <p className="text-xs nx-muted">
                {isAdmin ? 'Full access to NVIDIA/Gemini keys, providers & Admin Monitor.' : user?.email}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <Link to="/settings" className="px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-semibold">Manage Keys</Link>
            )}
            <button onClick={() => (user ? signOut() : lockAdmin())} className="px-3.5 py-1.5 rounded-full border border-white/20 text-xs font-semibold cursor-pointer hover:bg-white/10 flex items-center gap-1.5">
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Two-Card Apple TV+ Login: Google Account (Readers) + Single Admin Account */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. GOOGLE ACCOUNT ONLY */}
        <section className="rounded-3xl border nx-surface p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-white text-black grid place-items-center font-bold text-xl">
              G
            </div>
            <h2 className="text-xl font-bold">Continue with Google</h2>
            <p className="text-xs nx-muted leading-relaxed">
              Sign in with your Google account to sync your library, reading progress, highlights, and audiobook playback across devices. API keys remain strictly hidden.
            </p>
            <ul className="text-xs space-y-1.5 pt-2 nx-muted">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Access all books &amp; full descriptions</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Read EPUB / PDF / TXT &amp; stream audiobooks</li>
              <li className="flex items-center gap-2"><Lock className="w-3.5 h-3.5 text-amber-400" /> API keys &amp; Admin tools are hidden</li>
            </ul>
          </div>

          <div className="space-y-2">
            {oauthErr && <p className="text-xs text-rose-400">{oauthErr}</p>}
            {!configured && (
              <p className="text-[11px] text-amber-300/90 leading-relaxed">
                Google OAuth activates once Admin enters Supabase URL &amp; anon key in Settings (with Google enabled under Supabase → Auth → Providers).
              </p>
            )}
            <button
              onClick={() => signInWithGoogle().catch((e) => setOauthErr(e.message))}
              disabled={!configured}
              className="w-full py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-white/90 cursor-pointer disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <span>Sign in with Google</span>
            </button>
          </div>
        </section>

        {/* 2. SINGLE GLOBAL ADMIN ACCOUNT */}
        <section className="rounded-3xl border border-emerald-500/30 bg-emerald-950/15 p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 grid place-items-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Single Admin Account</h2>
              <p className="text-[11px] nx-muted">
                {configured
                  ? 'Enforced globally by Supabase (only 1 admin allowed)'
                  : hasLocalAdmin
                  ? 'Unlock local Admin with your passcode'
                  : 'First-time setup: create local Admin ID & passcode'}
              </p>
            </div>
          </div>

          {configured ? (
            <div className="space-y-3 text-xs nx-muted leading-relaxed pt-1">
              <p>
                Cloud mode is active. There is <strong>strictly one Admin account worldwide</strong> (enforced by a PostgreSQL unique index on <code>profiles.role = 'admin'</code>).
              </p>
              <p>
                Sign in with your designated Admin Google account on the left to automatically unlock <strong>Keys</strong> and <strong>Admin</strong>. Every other Google user receives reader access only.
              </p>
            </div>
          ) : (
            <>
              <p className="text-[11.5px] nx-muted leading-relaxed">
                Exclusive access to <strong>NVIDIA NIM</strong> &amp; <strong>Gemini</strong> API settings, book catalogue keys, provider switches, and Admin Monitor. Zero passwords are hardcoded in GitHub.
              </p>

              <form onSubmit={handleLocalAdmin} className="space-y-2.5 pt-2">
                <input
                  type="text"
                  value={adminId}
                  onChange={(e) => setAdminId(e.target.value)}
                  placeholder={hasLocalAdmin ? 'Admin ID' : 'Create Admin ID (min 3 chars)…'}
                  minLength={3}
                  required
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-400"
                />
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
                <button type="submit" className="w-full py-3 rounded-full border border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 text-sm font-semibold cursor-pointer">
                  {hasLocalAdmin ? 'Unlock Admin Account' : 'Create Admin Passcode & Sign In'}
                </button>
                {hasLocalAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirm('Reset local Admin login? For security, this also clears any API keys saved in this browser so you can start fresh.')) return;
                      localStorage.removeItem('ckbooks_admin_pass_sha256');
                      localStorage.removeItem('ckbooks_admin_id_sha256');
                      sessionStorage.removeItem('ckbooks_active_role');
                      try {
                        const s = JSON.parse(localStorage.getItem('nexus_settings_v1') || '{}');
                        localStorage.setItem('nexus_settings_v1', JSON.stringify({ ...s, googleBooksKey: '', nytBooksKey: '', isbndbKey: '', aiApiKey: '', supabaseAnonKey: '' }));
                      } catch {}
                      window.location.reload();
                    }}
                    className="w-full py-2 text-xs text-white/60 hover:text-white underline cursor-pointer"
                  >
                    Forgot passcode? Reset Admin &amp; clear browser keys
                  </button>
                )}
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};

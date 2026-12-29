import React, { useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw, Database, Activity, Search, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProviderHealth } from '../types';
import { getSearchAnalytics, runAllHealthChecks } from '../lib/providers';
import { FileStore } from '../lib/storage';
import { useSettings } from '../contexts/SettingsContext';
import { useLibrary } from '../contexts/LibraryContext';
import { useAuth } from '../contexts/AuthContext';

export const AdminPage: React.FC = () => {
  const { settings } = useSettings();
  const { library, highlights, collections } = useLibrary();
  const { isAdmin } = useAuth();
  const [health, setHealth] = useState<ProviderHealth[]>([]);
  const [checking, setChecking] = useState(false);
  const [storageStats, setStorageStats] = useState({ count: 0, bytes: 0 });
  const analytics = getSearchAnalytics();

  const runChecks = async () => {
    setChecking(true);
    setHealth(await runAllHealthChecks(settings));
    setStorageStats(await FileStore.totalBytes());
    setChecking(false);
  };

  useEffect(() => { if (isAdmin) runChecks(); }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-14 rounded-3xl border nx-surface p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-400 grid place-items-center">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold">Admin Dashboard Locked</h1>
        <p className="text-sm nx-muted">Guests can only browse, search, and read books. Sign in with the Admin account to monitor providers and analytics.</p>
        <Link to="/profile" className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-black text-sm font-semibold">
          Go to Admin Login
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-emerald-400" /> Admin &amp; System Monitor
          </h1>
          <p className="text-sm nx-muted mt-1">Live provider health checks, API errors, search analytics, storage usage, and catalogue metrics.</p>
        </div>
        <button onClick={runChecks} disabled={checking} className="nx-accent-bg px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} /> Run Health Checks
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border nx-surface p-4"><Database className="w-4 h-4 text-emerald-400 mb-2" /><p className="text-2xl font-bold">{library.length}</p><p className="text-xs nx-muted">Indexed User Items</p></div>
        <div className="rounded-2xl border nx-surface p-4"><Activity className="w-4 h-4 text-emerald-400 mb-2" /><p className="text-2xl font-bold">{health.filter((h) => h.status === 'online').length}/{health.length || 8}</p><p className="text-xs nx-muted">Providers Online</p></div>
        <div className="rounded-2xl border nx-surface p-4"><Search className="w-4 h-4 text-emerald-400 mb-2" /><p className="text-2xl font-bold">{analytics.length}</p><p className="text-xs nx-muted">Tracked Searches</p></div>
        <div className="rounded-2xl border nx-surface p-4"><Database className="w-4 h-4 text-emerald-400 mb-2" /><p className="text-2xl font-bold">{(storageStats.bytes / 1024 / 1024).toFixed(2)} MB</p><p className="text-xs nx-muted">{storageStats.count} Uploads • {collections.length} Lists • {highlights.length} Notes</p></div>
      </div>

      {/* Provider Health Table */}
      <section className="rounded-2xl border nx-surface overflow-hidden">
        <div className="p-4 border-b border-white/10 font-bold text-sm">Provider API Status</div>
        <div className="divide-y divide-white/5">
          {health.map((h) => (
            <div key={h.id} className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
              <div>
                <p className="font-semibold text-sm">{h.name}</p>
                <p className="nx-muted">{h.message}</p>
              </div>
              <span className={`px-2.5 py-1 rounded-full font-bold uppercase text-[10px] ${
                h.status === 'online' ? 'bg-emerald-500/15 text-emerald-400' :
                h.status === 'needs_key' ? 'bg-amber-500/15 text-amber-300' :
                h.status === 'degraded' ? 'bg-orange-500/15 text-orange-300' :
                'bg-rose-500/15 text-rose-400'
              }`}>
                {h.status.replace('_', ' ')}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Search Analytics */}
      <section className="rounded-2xl border nx-surface p-4 space-y-2">
        <h2 className="font-bold text-sm">Recent Search Analytics &amp; API Errors</h2>
        {analytics.length === 0 ? <p className="text-xs nx-muted">No searches logged yet.</p> : (
          <div className="divide-y divide-white/5 max-h-64 overflow-y-auto text-xs">
            {analytics.slice(0, 20).map((a, i) => (
              <div key={i} className="py-2 flex justify-between gap-3">
                <div>
                  <span className="font-semibold">{a.query}</span>
                  <span className="nx-muted ml-2">({a.resultCount} results)</span>
                  {a.errors?.length > 0 && <p className="text-rose-400 mt-0.5">{a.errors.join(' • ')}</p>}
                </div>
                <span className="nx-muted shrink-0">{new Date(a.ts).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

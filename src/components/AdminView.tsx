import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  KeyRound,
  Eye,
  MousePointerClick,
  Users,
  Check,
  X,
  RefreshCw,
  Settings,
  ShieldCheck,
  ExternalLink,
} from './icons/LucideIcons';
import { translations } from '../translations';
import { SystemConfig } from '../types';

interface AdminViewProps {
  lang: 'en' | 'ar';
}

export const AdminView: React.FC<AdminViewProps> = ({ lang }) => {
  const [pin, setPin] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const t = translations[lang];

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });

      const data = await res.json();
      if (res.ok && data.valid) {
        setIsAuthenticated(true);
        fetchAdminData(pin);
      } else {
        setAuthError(lang === 'ar' ? 'رمز الأمان غير صحيح' : 'Invalid Admin PIN');
      }
    } catch (err) {
      setAuthError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  const fetchAdminData = async (activePin = pin) => {
    setLoading(true);
    try {
      const [statsRes, configRes] = await Promise.all([
        fetch('/api/admin/stats', { headers: { 'x-admin-pin': activePin } }),
        fetch('/api/config'),
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
      if (configRes.ok) {
        const configData = await configRes.json();
        setConfig(configData);
      }
    } catch (err) {
      console.error('Failed to fetch admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleVerified = async (username: string, currentStatus: boolean) => {
    try {
      const res = await fetch('/api/admin/toggle-verified', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({
          username,
          verified: !currentStatus,
          verifiedStyle: 'gold',
        }),
      });

      if (res.ok) {
        setMessage(`Updated verification for @${username}`);
        fetchAdminData();
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updateAppVersion = async (newVersion: string) => {
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({ app_version: newVersion }),
      });

      if (res.ok) {
        setMessage(`Updated app_version to ${newVersion}`);
        fetchAdminData();
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#09090b] text-white">
        <div className="w-full max-w-md p-8 rounded-3xl bg-[#121216] border border-white/10 shadow-2xl text-center space-y-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <KeyRound className="w-7 h-7" />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">{t.admin_title}</h1>
            <p className="text-xs text-neutral-400 mt-1">
              {lang === 'ar'
                ? 'أدخل رمز الأمان للمتابعة (الافتراضي: 8888)'
                : 'Enter your Admin PIN to unlock control (Default: 8888)'}
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              maxLength={8}
              className="w-full text-center tracking-widest text-xl font-mono py-3 rounded-2xl bg-white/5 border border-white/10 text-white placeholder-neutral-600 focus:outline-none focus:border-blue-500"
            />

            {authError && <p className="text-xs text-rose-400">{authError}</p>}

            <button
              type="submit"
              disabled={loading || !pin}
              className="w-full py-3 rounded-2xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-all cursor-pointer shadow-lg disabled:opacity-50"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin mx-auto text-black" />
              ) : (
                t.verify_pin
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-white p-6 sm:p-10 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-400" />
            <h1 className="text-xl font-extrabold tracking-tight">{t.admin_title}</h1>
          </div>
          <p className="text-xs text-neutral-400 mt-1">
            System Config & Profile Governance (Phase 2 Architecture)
          </p>
        </div>

        <button
          onClick={() => fetchAdminData()}
          className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10 flex items-center gap-2 transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
          {message}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-medium">{t.total_profiles}</span>
            <Users className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black">{stats?.totalProfiles || 0}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-medium">{t.total_views}</span>
            <Eye className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-blue-400">
            {(stats?.totalViews || 0).toLocaleString()}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-medium">{t.total_clicks}</span>
            <MousePointerClick className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-emerald-400">
            {(stats?.totalClicks || 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* System Configuration Box */}
      <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-neutral-200">
          <Settings className="w-4 h-4 text-neutral-400" />
          <span>Remote System Config (`/api/config`)</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-neutral-400">app_version:</span>
            <span className="font-mono px-2 py-1 bg-black/40 rounded-lg text-blue-300">
              {config?.app_version || '1.0.0'}
            </span>
          </div>

          <button
            onClick={() => {
              const current = config?.app_version || '1.0.0';
              const parts = current.split('.');
              const bumped = `${parts[0]}.${parts[1]}.${Number(parts[2] || 0) + 1}`;
              updateAppVersion(bumped);
            }}
            className="px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/30 hover:bg-blue-500/30 font-semibold cursor-pointer"
          >
            Bump Remote Version (+1)
          </button>
        </div>
      </div>

      {/* Profiles Governance Table */}
      <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-4">
        <h2 className="text-sm font-bold text-neutral-200">Registered Profiles</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-white/10 text-neutral-400 uppercase tracking-wider">
                <th className="py-3 px-4">Profile</th>
                <th className="py-3 px-4">Views</th>
                <th className="py-3 px-4">Links</th>
                <th className="py-3 px-4">Verified Status</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {stats?.profiles?.map((p: any) => (
                <tr key={p.username} className="hover:bg-white/5">
                  <td className="py-3 px-4">
                    <div className="font-bold text-white">{p.displayName}</div>
                    <div className="font-mono text-neutral-400">@{p.username}</div>
                  </td>
                  <td className="py-3 px-4 font-mono">{p.views || 0}</td>
                  <td className="py-3 px-4 font-mono">{p.linksCount || 0}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                        p.verified
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-neutral-800 text-neutral-400'
                      }`}
                    >
                      {p.verified ? 'Verified' : 'Standard'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleVerified(p.username, p.verified)}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
                      >
                        Toggle Badge
                      </button>
                      <a
                        href={`/u/${p.username}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 rounded-lg text-neutral-400 hover:text-white"
                        title="View Live Link"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

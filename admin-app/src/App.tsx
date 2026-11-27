import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  KeyRound,
  BarChart3,
  Power,
  Link2,
  RefreshCw,
  Globe,
  Settings,
  Sparkles,
  Users,
} from './components/icons/LucideIcons';
import { adminTranslations } from './translations';
import { MasterSwitches } from './components/MasterSwitches';
import { VipManager } from './components/VipManager';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { ProfilesManager } from './components/ProfilesManager';
import { SubAdminsManager } from './components/SubAdminsManager';
import { useAdminRealtime } from './hooks/useRealtimeSync';

export const App: React.FC = () => {
  const [lang, setLang] = useState<'en' | 'ar'>('en');
  const [pin, setPin] = useState<string>(() => sessionStorage.getItem('admin_auth_pin') || '');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem('admin_is_authenticated') === 'true';
  });
  const [pinInput, setPinInput] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'analytics' | 'switches' | 'vip' | 'profiles' | 'subadmins'>('analytics');
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [vipCodes, setVipCodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [bumping, setBumping] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const t = adminTranslations[lang];

  // Language setting
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    if (lang === 'ar') {
      document.body.classList.add('font-arabic');
    } else {
      document.body.classList.remove('font-arabic');
    }
  }, [lang]);

  // TRUE INSTANT REAL-TIME STREAM: Live Push for Counters, Profiles & Switches
  const { isConnected, transport } = useAdminRealtime({
    pin,
    onAnalyticsUpdated: (newAnalytics) => {
      setAnalytics(newAnalytics);
    },
    onProfileUpdated: (payload) => {
      if (payload.profile) {
        setProfiles((prev) => {
          const idx = prev.findIndex((p) => p.username === payload.username);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = payload.profile;
            return next;
          }
          return [payload.profile, ...prev];
        });
      } else if (payload.action === 'deleted') {
        setProfiles((prev) => prev.filter((p) => p.username !== payload.username));
      }
    },
    onSystemConfig: (cfg) => {
      setAnalytics((prev: any) => (prev ? { ...prev, config: cfg } : prev));
    },
    onAdminPermissionUpdated: (payload) => {
      setMessage(lang === 'ar' ? 'تم تحديث صلاحيات المشرفين فورياً.' : 'Sub-admin permissions updated in real-time.');
      setTimeout(() => setMessage(null), 3000);
    },
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput }),
      });

      const data = await res.json();
      if (res.ok && data.valid) {
        setIsAuthenticated(true);
        setPin(pinInput);
        sessionStorage.setItem('admin_auth_pin', pinInput);
        sessionStorage.setItem('admin_is_authenticated', 'true');
        fetchAllData(pinInput);
      } else {
        setAuthError(t.invalid_pin);
      }
    } catch (err) {
      setAuthError('Connection error to BioLink Server');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllData = async (activePin = pin) => {
    if (!activePin) return;
    setLoading(true);

    try {
      const [analyticsRes, profilesRes, vipRes] = await Promise.all([
        fetch('/api/admin/analytics', { headers: { 'x-admin-pin': activePin } }),
        fetch('/api/admin/profiles', { headers: { 'x-admin-pin': activePin } }),
        fetch('/api/admin/vip-codes', { headers: { 'x-admin-pin': activePin } }),
      ]);

      if (analyticsRes.ok) {
        const aData = await analyticsRes.json();
        setAnalytics(aData);
      }
      if (profilesRes.ok) {
        const pData = await profilesRes.json();
        setProfiles(pData);
      }
      if (vipRes.ok) {
        const vData = await vipRes.json();
        setVipCodes(vData);
      }
    } catch (err) {
      console.error('Failed to fetch admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && pin) {
      fetchAllData(pin);
    }
  }, [isAuthenticated, pin]);

  const handleBumpVersion = async () => {
    setBumping(true);
    try {
      const res = await fetch('/api/admin/bump-version', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setMessage(`Updated remote app_version to v${data.new_version}. Active user browsers will auto-refresh.`);
        fetchAllData(pin);
        setTimeout(() => setMessage(null), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBumping(false);
    }
  };

  // Login Gate Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4 selection:bg-blue-500">
        <div className="w-full max-w-md p-8 sm:p-10 rounded-3xl bg-[#121216]/90 backdrop-blur-2xl border border-white/10 shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-xl">
            <KeyRound className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h1 className="text-xl font-extrabold text-white tracking-tight">
              {t.pin_gate_title}
            </h1>
            <p className="text-xs text-neutral-400">{t.pin_gate_desc}</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setAuthError(null);
              }}
              placeholder="••••"
              maxLength={8}
              autoFocus
              className="w-full text-center tracking-widest text-2xl font-mono py-3.5 px-4 rounded-2xl bg-white/5 border border-white/10 text-white placeholder-neutral-600 focus:outline-none focus:border-blue-500"
            />

            {authError && (
              <p className="text-xs text-rose-400 font-medium">{authError}</p>
            )}

            <button
              type="submit"
              disabled={loading || !pinInput.trim()}
              className="w-full py-3.5 rounded-2xl bg-white text-black font-extrabold text-xs tracking-wider uppercase hover:bg-neutral-200 transition-all cursor-pointer shadow-lg disabled:opacity-40"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin mx-auto text-black" />
              ) : (
                t.unlock_dashboard
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs text-neutral-500">
            <span>Default PIN: 8888</span>
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="text-neutral-400 hover:text-white"
            >
              {lang === 'en' ? 'العربية' : 'English'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full bg-[#09090b]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-sm tracking-tight text-white block">
                {t.admin_title}
              </span>
              <span className="text-[10px] text-neutral-400 block tracking-wider uppercase">
                {t.admin_subtitle}
              </span>
            </div>
          </div>

          {/* Right Controls: Realtime Indicator + Version Bump + Refresh + Bilingual */}
          <div className="flex items-center gap-3">
            {/* Realtime Stream Status */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-neutral-300">
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span>{isConnected ? `REALTIME (${transport.toUpperCase()})` : 'CONNECTING'}</span>
            </div>

            {/* Version Badge & Bump */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs">
              <span className="text-neutral-400">Version:</span>
              <span className="font-mono font-bold text-blue-300">
                v{analytics?.config?.app_version || '1.0.1'}
              </span>
              <button
                onClick={handleBumpVersion}
                disabled={bumping}
                className="ml-2 px-2 py-0.5 rounded-lg bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 font-bold text-[10px] cursor-pointer"
                title="Bump app_version remotely"
              >
                {bumping ? '...' : '+1 Bump'}
              </button>
            </div>

            {/* Refresh */}
            <button
              onClick={() => fetchAllData()}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white transition-all cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {/* Bilingual Switcher */}
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-300 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'العربية' : 'English'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Notification Toast */}
      {message && (
        <div className="p-3 bg-emerald-500/20 border-b border-emerald-500/30 text-emerald-300 text-xs text-center font-bold">
          {message}
        </div>
      )}

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-white/5 border border-white/10 max-w-2xl">
          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-white text-black shadow-lg'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{t.tab_analytics}</span>
          </button>

          <button
            onClick={() => setActiveTab('switches')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'switches'
                ? 'bg-white text-black shadow-lg'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{t.tab_switches}</span>
          </button>

          <button
            onClick={() => setActiveTab('vip')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'vip'
                ? 'bg-white text-black shadow-lg'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{t.tab_vip}</span>
          </button>

          <button
            onClick={() => setActiveTab('profiles')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'profiles'
                ? 'bg-white text-black shadow-lg'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{t.tab_profiles}</span>
          </button>

          <button
            onClick={() => setActiveTab('subadmins')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'subadmins'
                ? 'bg-white text-black shadow-lg'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'المشرفين والصلاحيات' : 'Sub-Admins'}</span>
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'analytics' && (
          <AnalyticsDashboard analytics={analytics} lang={lang} />
        )}

        {activeTab === 'switches' && (
          <MasterSwitches
            config={analytics?.config || {}}
            pin={pin}
            lang={lang}
            onUpdate={() => fetchAllData()}
          />
        )}

        {activeTab === 'vip' && (
          <VipManager
            vipCodes={vipCodes}
            pin={pin}
            lang={lang}
            onUpdate={() => fetchAllData()}
          />
        )}

        {activeTab === 'profiles' && (
          <ProfilesManager
            profiles={profiles}
            pin={pin}
            lang={lang}
            onUpdate={() => fetchAllData()}
          />
        )}

        {activeTab === 'subadmins' && (
          <SubAdminsManager pin={pin} lang={lang} />
        )}
      </main>
    </div>
  );
};

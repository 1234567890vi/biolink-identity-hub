import React, { useState, useEffect } from 'react';
import { translations } from './translations';
import { Profile, SystemConfig, Language } from './types';
import { BuilderView } from './components/BuilderView';
import { PublicProfileView } from './components/PublicProfileView';
import { VipGateModal } from './components/VipGateModal';
import { AmbientShapes } from './components/AmbientShapes';
import { Globe, RefreshCw, Sparkles, PauseCircle, KeyRound, Bell } from './components/icons/LucideIcons';
import { useRealtimeSync } from './hooks/useRealtimeSync';

const DEFAULT_PROFILE: Profile = {
  username: 'demo',
  displayName: 'Alexander Vance',
  bio: 'Founding Partner & Architect @ NeuralStudio. Exploring generative algorithms, tactile interfaces & modern aesthetics.',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
  avatarGlow: true,
  verified: true,
  verifiedStyle: 'gold',
  theme: 'glassmorphism',
  accentColor: '#3B82F6',
  layout: 'classic',
  darkMode: true,
  views: 1240,
  links: [
    {
      id: 'link_1',
      title: 'NeuralStudio Flagship Portfolio',
      subtitle: 'Selected works, spatial computing & high-end hardware',
      url: 'https://neuralstudio.design',
      icon: 'website',
      featured: true,
      active: true,
      clicks: 582,
    },
    {
      id: 'link_2',
      title: 'X / Twitter Updates',
      subtitle: 'Thoughts on digital identity & generative design',
      url: 'https://x.com/alexandervance',
      icon: 'x',
      featured: false,
      active: true,
      clicks: 341,
    },
    {
      id: 'link_3',
      title: 'GitHub Repositories',
      subtitle: 'Open-source design tokens & GPU-accelerated shaders',
      url: 'https://github.com/alexandervance',
      icon: 'github',
      featured: false,
      active: true,
      clicks: 220,
    },
    {
      id: 'link_4',
      title: 'LinkedIn Executive Network',
      subtitle: 'Advisory, investments & private partnerships',
      url: 'https://linkedin.com/in/alexandervance',
      icon: 'linkedin',
      featured: false,
      active: true,
      clicks: 97,
    },
  ],
};

export const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('en');
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [systemConfig, setSystemConfig] = useState<SystemConfig | null>(null);
  const [remoteUpdateToast, setRemoteUpdateToast] = useState<{ message: string; version: string } | null>(null);
  const [vipToken, setVipToken] = useState<string | null>(() => {
    return sessionStorage.getItem('biolink_vip_token') || null;
  });
  const [vipInfo, setVipInfo] = useState<any>(null);

  const t = translations[lang];

  // Route extraction
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Language & RTL setting
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    if (lang === 'ar') {
      document.body.classList.add('font-arabic');
    } else {
      document.body.classList.remove('font-arabic');
    }
  }, [lang]);

  // Record initial visit once
  useEffect(() => {
    let visitorId = localStorage.getItem('biolink_visitor_id');
    if (!visitorId) {
      visitorId = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('biolink_visitor_id', visitorId);
    }

    fetch('/api/analytics/project-visit', {
      method: 'POST',
      headers: { 'x-visitor-id': visitorId },
    }).catch(() => {});

    // Initial config fetch
    fetch('/api/config')
      .then((res) => res.json())
      .then((data) => {
        setSystemConfig(data);
        if (data.app_version) {
          localStorage.setItem('biolink_app_version', data.app_version);
        }
      })
      .catch(() => {});
  }, []);

  // TRUE INSTANT REAL-TIME PUSH: Zero-Refresh System Sync
  const { isConnected, transport } = useRealtimeSync({
    clientType: 'public',
    onSystemConfig: (cfg) => {
      setSystemConfig(cfg);
    },
    onRemoteAppUpdate: (payload) => {
      // Display sleek 1.5-second animated vector toast -> clear caches -> reload
      const msg = lang === 'ar'
        ? (payload.message_ar || 'جارٍ التحديث للإصدار الأحدث...')
        : (payload.message_en || 'Updating to latest version...');

      setRemoteUpdateToast({ message: msg, version: payload.new_version });

      setTimeout(async () => {
        try {
          if ('caches' in window) {
            const cacheNames = await caches.keys();
            await Promise.all(cacheNames.map((name) => caches.delete(name)));
          }
        } catch (e) {}

        if (payload.new_version) {
          localStorage.setItem('biolink_app_version', payload.new_version);
        }
        window.location.reload();
      }, 1500);
    },
  });

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Route: Public Profile (/u/:username)
  // CRUCIAL: Stays public and never asks for a VIP code
  const publicUserMatch = currentPath.match(/^\/u\/([a-zA-Z0-9_-]+)/);
  if (publicUserMatch) {
    const username = publicUserMatch[1];
    return (
      <PublicProfileView
        username={username}
        lang={lang}
        onNavigateHome={() => navigateTo('/')}
      />
    );
  }

  // Master Switch: Entire Project Stopped (Instantly unlocks/locks without refresh)
  if (systemConfig && systemConfig.project_enabled === false) {
    return (
      <div className="relative min-h-screen bg-[#09090b] text-white flex flex-col items-center justify-center p-6 selection:bg-amber-500">
        <AmbientShapes accentColor="#F59E0B" />
        <div className="relative z-10 max-w-md w-full p-8 sm:p-10 rounded-3xl bg-[#121216]/90 backdrop-blur-2xl border border-white/10 text-center space-y-6 shadow-2xl transition-all duration-300">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <PauseCircle className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              {lang === 'ar' ? 'المنصة متوقفة مؤقتاً' : 'Platform Temporarily Paused'}
            </h1>
            <p className="text-xs text-neutral-300 leading-relaxed">
              {lang === 'ar'
                ? systemConfig.maintenance_message_ar || 'المنصة متوقفة مؤقتاً لأعمال الصيانة المجدولة والتحديثات.'
                : systemConfig.maintenance_message_en || 'The platform is temporarily paused for scheduled maintenance and updates.'}
            </p>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-neutral-300 hover:text-white transition-all flex items-center gap-2 cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>{lang === 'en' ? 'العربية' : 'English'}</span>
            </button>
          </div>

          {/* Real-time connection badge */}
          <div className="pt-2 flex items-center justify-center gap-2 text-[10px] text-neutral-400 font-mono">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            <span>{isConnected ? `Real-time Live (${transport})` : 'Reconnecting...'}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#09090b] text-white selection:bg-blue-500 selection:text-white">
      {/* 3D Ambient Geometric Background */}
      <AmbientShapes theme="glassmorphism" accentColor="#3B82F6" />

      {/* Remote Update Toast */}
      {remoteUpdateToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-blue-600/90 border border-blue-400/40 backdrop-blur-xl text-white shadow-2xl flex items-center gap-3 animate-bounce">
          <RefreshCw className="w-4 h-4 animate-spin text-white" />
          <span className="text-xs font-bold">{remoteUpdateToast.message}</span>
        </div>
      )}

      {/* Live Announcement Bar */}
      {systemConfig?.announcement_text && (
        <div className="relative z-50 bg-blue-600/20 border-b border-blue-500/30 px-4 py-2 text-center text-xs font-medium text-blue-200 flex items-center justify-center gap-2 backdrop-blur-md">
          <Bell className="w-3.5 h-3.5 text-blue-400" />
          <span>{systemConfig.announcement_text}</span>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full bg-[#09090b]/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div
            onClick={() => navigateTo('/')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform duration-200">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-white group-hover:text-blue-400 transition-colors">
                BioLink<span className="text-blue-500">.hub</span>
              </span>
              <span className="block text-[10px] text-neutral-400 tracking-wider uppercase font-mono">
                Digital Identity OS
              </span>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-3">
            {/* Realtime Stream Indicator */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-neutral-400">
              <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span>{isConnected ? transport.toUpperCase() : 'CONNECTING'}</span>
            </div>

            {/* VIP Status Badge if unlocked */}
            {vipToken && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-medium">
                <KeyRound className="w-3.5 h-3.5" />
                <span>VIP Access Active</span>
              </div>
            )}

            {/* Language Switcher */}
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-200 transition-all cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-blue-400" />
              <span>{lang === 'en' ? 'العربية' : 'English'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content: VIP Gate or Interactive Bio Builder */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!vipToken ? (
          <VipGateModal
            lang={lang}
            onVerified={(token, info) => {
              setVipToken(token);
              setVipInfo(info);
              sessionStorage.setItem('biolink_vip_token', token);
            }}
          />
        ) : (
          <BuilderView
            initialProfile={DEFAULT_PROFILE}
            lang={lang}
            vipToken={vipToken}
            onViewPublicProfile={(username) => navigateTo(`/u/${username}`)}
          />
        )}
      </main>

      {/* Global Footer */}
      <footer className="relative z-10 w-full border-t border-white/5 py-8 text-center text-xs text-neutral-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} BioLink Hub. Modern Luxury Identity Architecture.</p>
          <div className="flex items-center gap-4 text-neutral-400">
            <span>FastAPI Real-Time Push</span>
            <span>•</span>
            <span>60 FPS GPU</span>
            <span>•</span>
            <span>Bilingual RTL/LTR</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

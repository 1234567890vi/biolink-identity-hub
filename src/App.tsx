import React, { useState, useEffect } from 'react';
import { translations } from './translations';
import { Profile, SystemConfig, Language } from './types';
import { BuilderView } from './components/BuilderView';
import { PublicProfileView } from './components/PublicProfileView';
import { AdminView } from './components/AdminView';
import { AmbientShapes } from './components/AmbientShapes';
import { Globe, RefreshCw, Sparkles, Shield } from './components/icons/LucideIcons';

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
  const [updateAvailable, setUpdateAvailable] = useState<string | null>(null);
  const [currentVersion, setCurrentVersion] = useState<string>('1.0.0');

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

  // Remote Update Polling (/api/config)
  useEffect(() => {
    const checkRemoteVersion = async () => {
      try {
        const res = await fetch('/api/config');
        if (res.ok) {
          const config: SystemConfig = await res.json();
          if (config.app_version) {
            const stored = localStorage.getItem('biolink_app_version');
            if (stored && stored !== config.app_version) {
              setUpdateAvailable(config.app_version);
            } else if (!stored) {
              localStorage.setItem('biolink_app_version', config.app_version);
              setCurrentVersion(config.app_version);
            }
          }
        }
      } catch (err) {
        // quiet failure
      }
    };

    checkRemoteVersion();
    const interval = setInterval(checkRemoteVersion, 25000); // Check every 25 seconds
    return () => clearInterval(interval);
  }, []);

  const handleApplyUpdate = () => {
    if (updateAvailable) {
      localStorage.setItem('biolink_app_version', updateAvailable);
    }
    // Smooth reload with cache clear
    window.location.reload();
  };

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Route Dispatching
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

  if (currentPath === '/admin') {
    return <AdminView lang={lang} />;
  }

  return (
    <div className="relative min-h-screen bg-[#09090b] text-white selection:bg-blue-500 selection:text-white">
      {/* 3D Ambient Geometric Background */}
      <AmbientShapes theme="glassmorphism" accentColor="#3B82F6" />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full bg-[#09090b]/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div
            onClick={() => navigateTo('/')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-white block">
                {t.app_title}
              </span>
              <span className="text-[10px] text-neutral-400 block tracking-wider uppercase">
                {t.app_subtitle}
              </span>
            </div>
          </div>

          {/* Right Tools: Language Switcher + Admin Shortcut */}
          <div className="flex items-center gap-3">
            {/* Bilingual Switcher */}
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-300 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'العربية' : 'English'}</span>
            </button>

            {/* Admin Portal Link */}
            <button
              onClick={() => navigateTo('/admin')}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-400 hover:text-white transition-all cursor-pointer"
              title="Admin Portal"
            >
              <Shield className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Remote Update Toast */}
      {updateAvailable && (
        <div className="sticky top-16 z-50 p-3 bg-blue-600 text-white flex items-center justify-between gap-4 text-xs font-medium shadow-xl px-6">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>
              {t.update_available}: v{updateAvailable}
            </span>
          </div>
          <button
            onClick={handleApplyUpdate}
            className="px-3 py-1 bg-white text-black font-bold rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            {t.reload_now}
          </button>
        </div>
      )}

      {/* Main Interactive Bio Builder */}
      <main className="relative z-10 pt-6">
        <BuilderView
          initialProfile={DEFAULT_PROFILE}
          lang={lang}
          onPublishSuccess={(url) => {
            console.log('Successfully published live at:', url);
          }}
        />
      </main>
    </div>
  );
};

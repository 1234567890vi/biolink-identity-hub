import React, { useEffect, useState } from 'react';
import { Share2, Sparkles, AlertCircle, ArrowLeft, PauseCircle, ShieldAlert } from './icons/LucideIcons';
import { Profile } from '../types';
import { ProfileView } from './ProfileView';
import { QRCodeModal } from './QRCodeModal';
import { AmbientShapes } from './AmbientShapes';
import { translations } from '../translations';
import { useRealtimeSync } from '../hooks/useRealtimeSync';

interface PublicProfileViewProps {
  username: string;
  lang: 'en' | 'ar';
  onNavigateHome: () => void;
}

export const PublicProfileView: React.FC<PublicProfileViewProps> = ({
  username,
  lang,
  onNavigateHome,
}) => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showQR, setShowQR] = useState(false);
  const t = translations[lang];

  // Fetch initial profile
  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/profiles/${encodeURIComponent(username)}`);
        const data = await res.json();
        if (!res.ok) {
          if (data.status === 'suspended' || data.error === 'profile_suspended') {
            throw new Error(lang === 'ar' ? 'تم تعليق هذا الرابط التعريفي مؤقتاً من قبل الإدارة.' : 'This bio link has been suspended by the administrator.');
          }
          if (data.error === 'all_links_paused') {
            throw new Error(lang === 'ar' ? 'خدمة الروابط متوقفة مؤقتاً لأعمال التحديث.' : 'All bio links are temporarily paused by the administrator.');
          }
          if (data.error === 'project_paused') {
            throw new Error(lang === 'ar' ? 'المنصة متوقفة مؤقتاً لأعمال الصيانة المجدولة.' : 'The platform is temporarily paused for scheduled maintenance.');
          }
          throw new Error('Profile not found');
        }
        if (isMounted) {
          setProfile(data);
          document.title = `${data.displayName} (@${data.username}) | BioLink Hub`;
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Profile not found');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [username, lang]);

  // TRUE INSTANT REAL-TIME PUSH: Zero-Refresh Live Updates
  useRealtimeSync({
    clientType: 'public',
    username,
    onProfileUpdated: (payload) => {
      if (payload.username?.toLowerCase() === username.toLowerCase()) {
        if (payload.action === 'deleted') {
          setError(lang === 'ar' ? 'تم حذف هذا الرابط التعريفي.' : 'This bio link has been removed.');
          setProfile(null);
        } else if (payload.profile) {
          setProfile(payload.profile);
          if (payload.profile.status === 'suspended') {
            setError(lang === 'ar' ? 'تم تعليق هذا الرابط التعريفي مؤقتاً من قبل الإدارة.' : 'This bio link has been suspended by the administrator.');
          } else {
            setError(null);
          }
        }
      }
    },
    onSystemConfig: (cfg) => {
      if (!cfg.all_links_enabled) {
        setError(lang === 'ar' ? 'خدمة الروابط متوقفة مؤقتاً لأعمال الصيانة.' : 'All bio links are temporarily paused by the administrator.');
      } else if (!cfg.project_enabled && cfg.pause_links_when_project_stopped) {
        setError(lang === 'ar' ? (cfg.maintenance_message_ar || 'المنصة متوقفة مؤقتاً.') : (cfg.maintenance_message_en || 'The platform is temporarily paused.'));
      } else {
        // If system is restored and profile itself is active, clear system-level error
        if (profile && profile.status === 'active') {
          setError(null);
        }
      }
    },
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090b]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          <span className="text-xs text-neutral-400 font-mono tracking-widest uppercase">
            Loading Identity...
          </span>
        </div>
      </div>
    );
  }

  // Suspended or System Paused State (Re-evaluates in real-time without reload)
  if (error || !profile || profile.status === 'suspended') {
    const isSuspended = profile?.status === 'suspended' || error?.includes('suspended') || error?.includes('paused') || error?.includes('تعليق');
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#09090b] text-white">
        <AmbientShapes accentColor={isSuspended ? '#F59E0B' : '#EF4444'} />
        <div className="relative z-10 max-w-md w-full p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-2xl text-center space-y-4 shadow-2xl transition-all duration-300">
          <div className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center ${isSuspended ? 'bg-amber-500/10 border border-amber-500/30 text-amber-400' : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'}`}>
            {isSuspended ? <PauseCircle className="w-7 h-7" /> : <AlertCircle className="w-7 h-7" />}
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            {isSuspended ? (lang === 'ar' ? 'الرابط التعريفي معطّل مؤقتاً' : 'Bio Link Temporarily Paused') : t.not_found_title}
          </h1>
          <p className="text-sm text-neutral-400">
            {error || (lang === 'ar' ? 'تم إيقاف هذا الرابط من قبل إدارة المنصة.' : 'This profile is currently suspended by administration.')}
          </p>
          <div className="pt-2">
            <button
              onClick={onNavigateHome}
              className="w-full py-3 rounded-2xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-black" />
              <span>{t.create_yours}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentUrl = window.location.href;

  return (
    <div className="relative min-h-screen bg-[#09090b] text-white flex flex-col items-center justify-between overflow-x-hidden">
      {/* 3D Ambient Shapes with GPU acceleration */}
      <AmbientShapes theme={profile.theme} accentColor={profile.accentColor} />

      {/* Floating Header Bar */}
      <header className="relative z-20 w-full max-w-md px-4 pt-6 flex items-center justify-between">
        <button
          onClick={onNavigateHome}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-neutral-400 hover:text-white hover:bg-white/10 text-xs backdrop-blur-md transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'الرئيسية' : 'Hub'}</span>
        </button>

        <button
          onClick={() => setShowQR(true)}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500/20 text-xs font-medium backdrop-blur-md transition-all cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{t.share_profile}</span>
        </button>
      </header>

      {/* Render Profile Live (smooth transitions on badge, links, theme) */}
      <main className="relative z-10 w-full max-w-md px-4 py-8 flex-1 flex flex-col justify-center">
        <ProfileView profile={profile} />
      </main>

      {/* Footer Branding */}
      <footer className="relative z-20 w-full max-w-md px-4 pb-6 text-center">
        <button
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 text-xs text-neutral-400 hover:text-white transition-colors cursor-pointer"
        >
          <span className="font-semibold tracking-wider uppercase text-[10px] text-neutral-400">
            {lang === 'ar' ? 'تم الإنشاء بواسطة' : 'Powered by'}
          </span>
          <span className="font-bold text-neutral-200">BioLink Hub</span>
        </button>
      </footer>

      {/* QR Code Modal */}
      {showQR && (
        <QRCodeModal
          url={currentUrl}
          username={profile.username}
          accentColor={profile.accentColor}
          lang={lang}
          onClose={() => setShowQR(false)}
        />
      )}
    </div>
  );
};

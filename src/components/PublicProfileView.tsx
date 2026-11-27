import React, { useEffect, useState } from 'react';
import { Share2, Sparkles, AlertCircle, ArrowLeft } from './icons/LucideIcons';
import { Profile } from '../types';
import { ProfileView } from './ProfileView';
import { QRCodeModal } from './QRCodeModal';
import { AmbientShapes } from './AmbientShapes';
import { translations } from '../translations';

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

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/profiles/${username}`);
        if (!res.ok) {
          throw new Error('Profile not found');
        }
        const data = await res.json();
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
  }, [username]);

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

  if (error || !profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#09090b] text-white">
        <AmbientShapes accentColor="#EF4444" />
        <div className="relative z-10 max-w-md w-full p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">{t.not_found_title}</h1>
          <p className="text-sm text-neutral-400">{t.not_found_desc}</p>
          <button
            onClick={onNavigateHome}
            className="w-full py-3 rounded-2xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-black" />
            <span>{t.create_yours}</span>
          </button>
        </div>
      </div>
    );
  }

  const currentUrl = window.location.href;

  return (
    <div className="relative min-h-screen bg-[#09090b] text-white flex flex-col items-center justify-between overflow-x-hidden">
      {/* 3D Ambient Shapes */}
      <AmbientShapes theme={profile.theme} accentColor={profile.accentColor} />

      {/* Floating Share Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setShowQR(true)}
          className="p-4 rounded-full bg-white text-black shadow-2xl hover:scale-110 active:scale-95 transition-all cursor-pointer flex items-center justify-center group"
          style={{
            boxShadow: `0 10px 30px -5px ${profile.accentColor}80`,
          }}
          title={t.share_button}
        >
          <Share2 className="w-5 h-5 text-black" />
        </button>
      </div>

      {/* Public Profile Card Viewport */}
      <main className="relative z-10 w-full max-w-xl mx-auto flex-1 flex flex-col justify-start">
        <ProfileView profile={profile} lang={lang} />
      </main>

      {/* Clean Bottom Banner */}
      <footer className="relative z-10 py-6 text-center text-xs text-neutral-400 border-t border-white/5 w-full flex items-center justify-center gap-2">
        <span>{t.powered_by}</span>
        <button
          onClick={onNavigateHome}
          className="text-white font-bold underline hover:text-blue-400 transition-colors cursor-pointer"
        >
          {t.create_yours}
        </button>
      </footer>

      {/* Themed QR Code Sharing Modal */}
      <QRCodeModal
        isOpen={showQR}
        onClose={() => setShowQR(false)}
        profile={profile}
        url={currentUrl}
        lang={lang}
      />
    </div>
  );
};

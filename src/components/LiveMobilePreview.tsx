import React from 'react';
import { Profile } from '../types';
import { ProfileView } from './ProfileView';
import { Wifi, Battery, Signal, ExternalLink } from './icons/LucideIcons';

interface LiveMobilePreviewProps {
  profile: Profile;
  lang?: 'en' | 'ar';
}

export const LiveMobilePreview: React.FC<LiveMobilePreviewProps> = ({
  profile,
  lang = 'en',
}) => {
  const currentTime = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <div className="relative flex flex-col items-center justify-center w-full py-2">
      {/* Phone Hardware Mockup Shell */}
      <div className="relative w-[340px] sm:w-[370px] h-[720px] rounded-[52px] bg-[#0c0d12] p-3 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.12),inset_0_0_0_2px_rgba(0,0,0,0.9)] border-4 border-[#24252f] flex flex-col overflow-hidden select-none">
        {/* Dynamic Island / Hardware Notch */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-6 bg-black rounded-full z-30 flex items-center justify-between px-2 shadow-sm pointer-events-none">
          <div className="w-2.5 h-2.5 rounded-full bg-[#111] border border-white/10" />
          <div className="w-2.5 h-2.5 rounded-full bg-blue-950/60 border border-blue-400/20" />
        </div>

        {/* Status Bar */}
        <div className="w-full h-8 px-6 pt-1 flex items-center justify-between text-[11px] font-semibold text-neutral-300 z-20 shrink-0">
          <span>{currentTime}</span>
          <div className="flex items-center gap-1.5 opacity-80">
            <Signal className="w-3 h-3" />
            <Wifi className="w-3 h-3" />
            <Battery className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Screen Bezel & Scrollable Viewport */}
        <div className="relative flex-1 w-full rounded-[40px] overflow-y-auto overflow-x-hidden no-scrollbar bg-black border border-white/5">
          <ProfileView profile={profile} lang={lang} />
        </div>

        {/* Home Indicator Bar */}
        <div className="w-full h-4 flex items-center justify-center shrink-0 pt-1 pointer-events-none">
          <div className="w-32 h-1 rounded-full bg-white/30" />
        </div>
      </div>

      {/* Quick Info under the mockup */}
      <div className="mt-3 text-xs text-neutral-400 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span>{lang === 'ar' ? 'معاينة حية فورية وتفاعلية' : 'Real-time Interactive Preview'}</span>
      </div>
    </div>
  );
};

import React from 'react';
import { Profile, ProfileLink, ThemeType } from '../types';
import { BrandIcon } from './icons/BrandIcons';
import { VerifiedBadge } from './icons/VerifiedBadge';
import { Eye, ExternalLink } from './icons/LucideIcons';

interface ProfileViewProps {
  profile: Profile;
  onLinkClick?: (linkId: string, url: string) => void;
  lang?: 'en' | 'ar';
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onLinkClick,
  lang = 'en',
}) => {
  const {
    displayName,
    username,
    bio,
    avatarUrl,
    avatarGlow,
    verified,
    verifiedStyle,
    theme = 'glassmorphism',
    accentColor = '#3B82F6',
    layout = 'classic',
    darkMode = true,
    views = 0,
    links = [],
  } = profile;

  const activeLinks = links.filter((l) => l.active);

  const handleLinkAction = (e: React.MouseEvent, link: ProfileLink) => {
    if (onLinkClick) {
      onLinkClick(link.id, link.url);
    } else {
      // Background click track
      try {
        fetch(`/api/links/${link.id}/click`, { method: 'POST' }).catch(() => {});
      } catch (err) {}
      window.open(link.url, '_blank', 'noopener,noreferrer');
    }
  };

  // --------------------------------------------------------------------------
  // Theme-Specific Class Generators
  // --------------------------------------------------------------------------
  const getContainerThemeClasses = (t: ThemeType) => {
    switch (t) {
      case 'bento':
        return darkMode
          ? 'bg-[#0b0c10] text-neutral-100'
          : 'bg-[#f4f5f8] text-neutral-900';
      case 'neon':
        return 'bg-[#09090b] text-neutral-100 selection:bg-purple-500';
      case 'minimalist':
        return darkMode
          ? 'bg-[#121214] text-neutral-100 border border-neutral-800'
          : 'bg-[#fafafa] text-neutral-900 border border-neutral-200';
      case 'tactile':
        return darkMode
          ? 'bg-[#18181b] text-neutral-100'
          : 'bg-[#e4e4e7] text-neutral-800';
      case 'aurora':
        return 'bg-[#0d0e15] text-neutral-100';
      case 'glassmorphism':
      default:
        return darkMode
          ? 'bg-[#09090b]/90 text-neutral-100'
          : 'bg-white/90 text-neutral-900';
    }
  };

  const getLinkCardClasses = (link: ProfileLink, index: number) => {
    const isFeatured = link.featured;
    const base =
      'group relative flex items-center w-full transition-all duration-200 cursor-pointer text-left select-none';

    switch (theme) {
      case 'bento': {
        const isWide = index % 3 === 0 || isFeatured;
        return `${base} ${
          isWide ? 'col-span-2' : 'col-span-1'
        } p-4 rounded-3xl bg-[#16161d] border border-white/10 hover:border-white/30 hover:scale-[1.02] shadow-lg flex-col justify-between min-h-[100px]`;
      }

      case 'neon':
        return `${base} p-4 rounded-2xl bg-[#0d0d12] border border-white/10 hover:border-blue-500/80 hover:shadow-[0_0_20px_rgba(59,130,246,0.35)] hover:scale-[1.01]`;

      case 'minimalist':
        return `${base} p-4 rounded-xl ${
          darkMode
            ? 'bg-neutral-900/60 border border-white/5 hover:border-white/20'
            : 'bg-white border border-neutral-200 hover:border-neutral-400'
        } hover:translate-x-1`;

      case 'tactile':
        return `${base} p-4 rounded-2xl bg-neutral-800 border-2 border-neutral-700 shadow-tactile active:shadow-tactile-pressed active:translate-y-1 hover:bg-neutral-750`;

      case 'aurora':
        return `${base} p-4 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/15 hover:border-white/35 hover:bg-white/10 shadow-glass hover:scale-[1.01]`;

      case 'glassmorphism':
      default:
        return `${base} p-4 rounded-2xl bg-white/[0.07] backdrop-blur-2xl border border-white/15 hover:border-white/30 hover:bg-white/[0.12] shadow-glass hover:scale-[1.01]`;
    }
  };

  return (
    <div
      className={`w-full min-h-full py-8 px-4 flex flex-col items-center transition-colors duration-300 ${getContainerThemeClasses(
        theme
      )}`}
    >
      {/* Profile Header */}
      <div className="flex flex-col items-center text-center max-w-md w-full mb-8">
        {/* Avatar */}
        <div className="relative mb-4 group select-none">
          {avatarGlow && (
            <div
              className="absolute -inset-1 rounded-full blur-[8px] opacity-70 group-hover:opacity-100 transition-opacity animate-pulse-slow will-change-transform"
              style={{ backgroundColor: accentColor }}
            />
          )}
          <div
            className="relative w-24 h-24 rounded-full overflow-hidden border-2 bg-neutral-900 shadow-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
            style={{
              borderColor: avatarGlow ? accentColor : 'rgba(255, 255, 255, 0.2)',
            }}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-full h-full object-cover"
                loading="eager"
              />
            ) : (
              <span className="text-2xl font-black text-neutral-400 uppercase">
                {username ? username.slice(0, 2) : 'ID'}
              </span>
            )}
          </div>
        </div>

        {/* Display Name + Verified Badge */}
        <div className="flex items-center justify-center gap-2 mb-1 px-4">
          <h1 className="text-xl font-extrabold tracking-tight truncate max-w-[280px]">
            {displayName || 'Untitled Identity'}
          </h1>
          {verified && <VerifiedBadge style={verifiedStyle} size={18} />}
        </div>

        {/* Username Handle */}
        <p className="text-xs font-mono font-medium tracking-wide text-neutral-400 mb-3">
          @{username || 'username'}
        </p>

        {/* Bio */}
        {bio && (
          <p className="text-sm text-neutral-300 leading-relaxed max-w-sm px-2 mb-4 font-normal">
            {bio}
          </p>
        )}

        {/* Stats Pill */}
        <div className="flex items-center gap-4 text-xs text-neutral-400 px-3 py-1 rounded-full bg-white/5 border border-white/10 select-none">
          <div className="flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-neutral-400" />
            <span>{views.toLocaleString()} {lang === 'ar' ? 'مشاهدة' : 'views'}</span>
          </div>
          <span className="w-1 h-1 rounded-full bg-neutral-600" />
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-neutral-300">{activeLinks.length}</span>
            <span>{lang === 'ar' ? 'روابط' : 'links'}</span>
          </div>
        </div>
      </div>

      {/* Links Layout */}
      <div
        className={`w-full max-w-md ${
          layout === 'bento' && theme === 'bento'
            ? 'grid grid-cols-2 gap-3.5'
            : 'flex flex-col gap-3.5'
        }`}
      >
        {activeLinks.length === 0 ? (
          <div className="py-12 px-6 rounded-3xl border border-dashed border-white/10 text-center text-neutral-400 text-sm">
            {lang === 'ar'
              ? 'لم تتم إضافة أي روابط بعد.'
              : 'No links available yet.'}
          </div>
        ) : (
          activeLinks.map((link, index) => {
            const isBento = layout === 'bento' && theme === 'bento';
            const isWide = index % 3 === 0 || link.featured;

            return (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => handleLinkAction(e, link)}
                className={getLinkCardClasses(link, index)}
              >
                {/* Shimmer Highlight Effect */}
                {link.featured && (
                  <div
                    className="absolute -inset-[1px] rounded-2xl opacity-40 blur-[1px] animate-pulse pointer-events-none"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
                    }}
                  />
                )}

                {isBento ? (
                  /* Bento Modular Card Layout */
                  <div className="flex flex-col justify-between h-full w-full">
                    <div className="flex items-center justify-between w-full mb-3">
                      <div
                        className="p-2.5 rounded-2xl bg-white/10 flex items-center justify-center text-white shrink-0"
                        style={{ color: accentColor }}
                      >
                        <BrandIcon name={link.icon} size={20} />
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-neutral-400 opacity-60 group-hover:opacity-100 transition-opacity" />
                    </div>

                    <div className="w-full">
                      <h3 className="text-sm font-bold text-neutral-100 group-hover:text-white transition-colors truncate">
                        {link.title}
                      </h3>
                      {link.subtitle && isWide && (
                        <p className="text-xs text-neutral-400 mt-1 line-clamp-1">
                          {link.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Classic List Layout */
                  <div className="flex items-center justify-between w-full gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="p-2.5 rounded-2xl bg-white/10 flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform"
                        style={{ color: accentColor }}
                      >
                        <BrandIcon name={link.icon} size={20} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-neutral-100 group-hover:text-white transition-colors truncate">
                          {link.title}
                        </div>
                        {link.subtitle && (
                          <p className="text-xs text-neutral-400 truncate mt-0.5">
                            {link.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2 pl-2">
                      <ExternalLink className="w-4 h-4 text-neutral-400 opacity-60 group-hover:opacity-100 group-hover:text-white transition-all" />
                    </div>
                  </div>
                )}
              </a>
            );
          })
        )}
      </div>

      {/* Footer Branding */}
      <div className="mt-12 text-center text-[11px] text-neutral-500 font-medium tracking-wider uppercase select-none">
        BioLink Hub
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  Link2,
  Palette,
  User,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Check,
  Share2,
  ExternalLink,
  ShieldCheck,
  Globe,
  Sun,
  Moon,
  QrCode,
  Copy,
  AlertCircle,
  Eye,
  MousePointerClick,
} from './icons/LucideIcons';
import { Profile, ProfileLink, ThemeType, VerifiedStyle, LayoutType, IconType } from '../types';
import { translations } from '../translations';
import { AvatarUpload } from './AvatarUpload';
import { VerifiedBadge } from './icons/VerifiedBadge';
import { BrandIcon } from './icons/BrandIcons';
import { LiveMobilePreview } from './LiveMobilePreview';
import { QRCodeModal } from './QRCodeModal';

interface BuilderViewProps {
  initialProfile: Profile;
  lang: 'en' | 'ar';
  vipToken?: string;
  onPublishSuccess?: (publishedUrl: string, profile: Profile) => void;
}

const BRAND_OPTIONS: { id: IconType; label: string }[] = [
  { id: 'website', label: 'Website / Portfolio' },
  { id: 'x', label: 'X (Twitter)' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'snapchat', label: 'Snapchat' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'github', label: 'GitHub' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'email', label: 'Email' },
  { id: 'custom', label: 'Custom Link' },
];

const ACCENT_COLORS = [
  { hex: '#3B82F6', name: 'Royal Blue' },
  { hex: '#D4AF37', name: 'Sovereign Gold' },
  { hex: '#8B5CF6', name: 'Imperial Violet' },
  { hex: '#10B981', name: 'Emerald Green' },
  { hex: '#EF4444', name: 'Crimson Ruby' },
  { hex: '#E2E8F0', name: 'Platinum' },
];

const THEMES: { id: ThemeType; nameKey: string; desc: string }[] = [
  { id: 'glassmorphism', nameKey: 'theme_glassmorphism', desc: 'Frosted glass & 3D ambient shapes' },
  { id: 'bento', nameKey: 'theme_bento', desc: 'Asymmetrical modular luxury cards' },
  { id: 'neon', nameKey: 'theme_neon', desc: 'Obsidian black with glowing borders' },
  { id: 'minimalist', nameKey: 'theme_minimalist', desc: 'Crisp editorial aesthetic' },
  { id: 'tactile', nameKey: 'theme_tactile', desc: '3D physical extruded buttons' },
  { id: 'aurora', nameKey: 'theme_aurora', desc: 'Dynamic GPU gradient waves' },
];

export const BuilderView: React.FC<BuilderViewProps> = ({
  initialProfile,
  lang,
  vipToken,
  onPublishSuccess,
}) => {
  const t = translations[lang];
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishMessage, setPublishMessage] = useState<string | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string>('');
  const [showQR, setShowQR] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<{
    checking: boolean;
    available?: boolean;
    message?: string;
  }>({ checking: false });

  // Real-time username check with debounce
  useEffect(() => {
    if (!profile.username || profile.username === initialProfile.username) {
      setUsernameStatus({ checking: false, available: true });
      return;
    }

    const timer = setTimeout(async () => {
      setUsernameStatus({ checking: true });
      try {
        const res = await fetch(`/api/check-username/${profile.username}?current=${initialProfile.username}`);
        const data = await res.json();
        setUsernameStatus({
          checking: false,
          available: data.available,
          message: data.reason,
        });
      } catch (err) {
        setUsernameStatus({ checking: false, available: true });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [profile.username, initialProfile.username]);

  // Profile Change Helpers
  const updateField = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const addLink = () => {
    const newLink: ProfileLink = {
      id: `link_${Date.now()}`,
      title: lang === 'ar' ? 'رابط جديد' : 'New Link',
      subtitle: '',
      url: 'https://',
      icon: 'website',
      featured: false,
      active: true,
      clicks: 0,
    };
    setProfile((prev) => ({
      ...prev,
      links: [newLink, ...prev.links],
    }));
  };

  const updateLink = (id: string, updates: Partial<ProfileLink>) => {
    setProfile((prev) => ({
      ...prev,
      links: prev.links.map((link) =>
        link.id === id ? { ...link, ...updates } : link
      ),
    }));
  };

  const deleteLink = (id: string) => {
    setProfile((prev) => ({
      ...prev,
      links: prev.links.filter((link) => link.id !== id),
    }));
  };

  const moveLink = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= profile.links.length) return;

    const newLinks = [...profile.links];
    const temp = newLinks[index];
    newLinks[index] = newLinks[targetIndex];
    newLinks[targetIndex] = temp;

    setProfile((prev) => ({ ...prev, links: newLinks }));
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    setPublishMessage(null);

    try {
      const token = vipToken || sessionStorage.getItem('biolink_vip_token') || '';
      const res = await fetch(`/api/profiles?current=${initialProfile.username}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-vip-token': token,
        },
        body: JSON.stringify(profile),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to publish profile');
      }

      const liveUrl = data.publicUrl || `${window.location.origin}/u/${profile.username}`;
      setPublishedUrl(liveUrl);
      setPublishMessage(t.published_success);

      // Trigger Luxury Celebration Confetti
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: [profile.accentColor, '#D4AF37', '#ffffff'],
      });

      if (onPublishSuccess) {
        onPublishSuccess(liveUrl, profile);
      }
    } catch (err: any) {
      setPublishMessage(err.message || 'An error occurred during publishing');
    } finally {
      setIsPublishing(false);
    }
  };

  const liveHref = `${window.location.origin}/u/${profile.username}`;

  return (
    <div className="w-full min-h-screen pb-20">
      {/* Mobile Tab Switcher */}
      <div className="lg:hidden sticky top-16 z-30 flex items-center justify-center p-2 bg-[#09090b]/90 backdrop-blur-md border-b border-white/10 mb-6">
        <div className="flex rounded-2xl bg-white/5 p-1 border border-white/10 max-w-xs w-full">
          <button
            onClick={() => setActiveTab('editor')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'editor'
                ? 'bg-white text-black shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            {t.editor_tab}
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'preview'
                ? 'bg-white text-black shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            {t.preview_tab}
          </button>
        </div>
      </div>

      {/* Main Split-Screen Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Controls & Builder */}
        <div
          className={`lg:col-span-7 space-y-6 ${
            activeTab === 'editor' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Action Bar: Publish + Share */}
          <div className="sticky top-20 z-20 p-4 rounded-3xl bg-[#121216]/80 backdrop-blur-2xl border border-white/10 shadow-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-mono text-neutral-300">
                /u/{profile.username}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowQR(true)}
                className="px-3.5 py-2 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-neutral-200 transition-all flex items-center gap-1.5 cursor-pointer"
                title={t.share_button}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.share_button}</span>
              </button>

              <a
                href={liveHref}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-neutral-200 transition-all flex items-center gap-1.5 cursor-pointer"
                title={t.view_live}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.view_live}</span>
              </a>

              <button
                type="button"
                onClick={handlePublish}
                disabled={isPublishing}
                className="px-5 py-2.5 rounded-2xl bg-white text-black font-extrabold text-xs hover:bg-neutral-200 transition-all flex items-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
                style={{
                  boxShadow: `0 8px 25px -4px ${profile.accentColor}60`,
                }}
              >
                <Sparkles className="w-4 h-4 text-black" />
                <span>{isPublishing ? t.publishing : t.publish_button}</span>
              </button>
            </div>
          </div>

          {/* Success Banner */}
          {publishMessage && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center justify-between gap-3 animate-in fade-in duration-300">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{publishMessage}</span>
              </div>
              <a
                href={publishedUrl || liveHref}
                target="_blank"
                rel="noreferrer"
                className="underline font-bold hover:text-white shrink-0"
              >
                {t.view_live}
              </a>
            </div>
          )}

          {/* Section 1: Profile Identity */}
          <div className="p-6 rounded-3xl bg-[#121216]/60 backdrop-blur-xl border border-white/10 shadow-lg space-y-5">
            <div className="flex items-center gap-2.5 pb-2 border-b border-white/10">
              <User className="w-4 h-4 text-neutral-400" />
              <h2 className="text-sm font-bold tracking-tight uppercase text-neutral-200">
                {t.identity_section}
              </h2>
            </div>

            {/* Avatar Upload */}
            <AvatarUpload
              avatarUrl={profile.avatarUrl}
              glow={profile.avatarGlow}
              accentColor={profile.accentColor}
              onChange={(newUrl) => updateField('avatarUrl', newUrl)}
              lang={lang}
            />

            {/* Glow Ring Toggle */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-neutral-300" />
                <span className="text-xs font-medium text-neutral-200">{t.glow_ring}</span>
              </div>
              <input
                type="checkbox"
                checked={!!profile.avatarGlow}
                onChange={(e) => updateField('avatarGlow', e.target.checked)}
                className="w-4 h-4 accent-blue-500 rounded cursor-pointer"
              />
            </div>

            {/* Display Name */}
            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                {t.display_name}
              </label>
              <input
                type="text"
                value={profile.displayName}
                onChange={(e) => updateField('displayName', e.target.value)}
                placeholder={t.display_name_placeholder}
                className="w-full px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>

            {/* Username / Slug */}
            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                {t.username}
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-neutral-500 text-sm font-mono select-none">
                  /u/
                </span>
                <input
                  type="text"
                  value={profile.username}
                  onChange={(e) =>
                    updateField(
                      'username',
                      e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '')
                    )
                  }
                  placeholder={t.username_placeholder}
                  className="w-full pl-12 pr-10 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-sm text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                <div className="absolute right-3">
                  {usernameStatus.checking ? (
                    <span className="text-[10px] text-neutral-400 animate-pulse">...</span>
                  ) : usernameStatus.available ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400" />
                  )}
                </div>
              </div>
              {usernameStatus.message && (
                <p className="text-[11px] text-rose-400 mt-1">
                  {usernameStatus.message}
                </p>
              )}
            </div>

            {/* Bio */}
            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                {t.bio}
              </label>
              <textarea
                rows={3}
                value={profile.bio}
                onChange={(e) => updateField('bio', e.target.value)}
                placeholder={t.bio_placeholder}
                className="w-full px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500 transition-colors resize-none"
              />
            </div>

            {/* Verified Badge Selector */}
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-neutral-300" />
                  <span className="text-xs font-bold text-neutral-200">
                    {t.verified_badge}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={profile.verified}
                  onChange={(e) => updateField('verified', e.target.checked)}
                  className="w-4 h-4 accent-blue-500 rounded cursor-pointer"
                />
              </div>

              {profile.verified && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10">
                  {(['blue', 'gold', 'purple', 'emerald'] as VerifiedStyle[]).map(
                    (styleKey) => (
                      <button
                        key={styleKey}
                        type="button"
                        onClick={() => updateField('verifiedStyle', styleKey)}
                        className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
                          profile.verifiedStyle === styleKey
                            ? 'bg-white/15 border-white text-white'
                            : 'bg-white/5 border-white/10 text-neutral-400 hover:text-white'
                        }`}
                      >
                        <VerifiedBadge style={styleKey} size={15} />
                        <span className="capitalize">{styleKey}</span>
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Luxury Themes & Appearance */}
          <div className="p-6 rounded-3xl bg-[#121216]/60 backdrop-blur-xl border border-white/10 shadow-lg space-y-5">
            <div className="flex items-center gap-2.5 pb-2 border-b border-white/10">
              <Palette className="w-4 h-4 text-neutral-400" />
              <h2 className="text-sm font-bold tracking-tight uppercase text-neutral-200">
                {t.themes_section}
              </h2>
            </div>

            {/* 6 Luxury Themes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {THEMES.map((th) => {
                const isSelected = profile.theme === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => updateField('theme', th.id)}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-white/15 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.2)]'
                        : 'bg-white/5 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="text-sm font-bold text-white">
                        {t[th.nameKey as keyof typeof t] || th.id}
                      </span>
                      {isSelected && (
                        <Check className="w-4 h-4 text-blue-400" />
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-400">{th.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Layout Style (Classic vs Bento) */}
            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-2">
                {t.layout_style}
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => updateField('layout', 'classic')}
                  className={`py-2.5 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    profile.layout === 'classic'
                      ? 'bg-white text-black border-white'
                      : 'bg-white/5 text-neutral-400 border-white/10 hover:text-white'
                  }`}
                >
                  {t.layout_classic}
                </button>
                <button
                  type="button"
                  onClick={() => updateField('layout', 'bento')}
                  className={`py-2.5 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    profile.layout === 'bento'
                      ? 'bg-white text-black border-white'
                      : 'bg-white/5 text-neutral-400 border-white/10 hover:text-white'
                  }`}
                >
                  {t.layout_bento}
                </button>
              </div>
            </div>

            {/* Accent Color Picker */}
            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-2">
                {t.accent_color}
              </label>
              <div className="flex items-center gap-3 flex-wrap">
                {ACCENT_COLORS.map((col) => (
                  <button
                    key={col.hex}
                    type="button"
                    onClick={() => updateField('accentColor', col.hex)}
                    className="relative w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 flex items-center justify-center cursor-pointer"
                    style={{
                      backgroundColor: col.hex,
                      borderColor:
                        profile.accentColor === col.hex ? '#ffffff' : 'transparent',
                    }}
                    title={col.name}
                  >
                    {profile.accentColor === col.hex && (
                      <Check className="w-4 h-4 text-white drop-shadow" />
                    )}
                  </button>
                ))}
                {/* Custom Hex input */}
                <input
                  type="color"
                  value={profile.accentColor}
                  onChange={(e) => updateField('accentColor', e.target.value)}
                  className="w-8 h-8 rounded-full bg-transparent border-0 cursor-pointer"
                  title="Custom Color"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Links & Social Platforms */}
          <div className="p-6 rounded-3xl bg-[#121216]/60 backdrop-blur-xl border border-white/10 shadow-lg space-y-5">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <Link2 className="w-4 h-4 text-neutral-400" />
                <h2 className="text-sm font-bold tracking-tight uppercase text-neutral-200">
                  {t.links_section}
                </h2>
              </div>
              <button
                type="button"
                onClick={addLink}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-bold text-white transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.add_link}</span>
              </button>
            </div>

            {/* Links List */}
            <div className="space-y-4">
              {profile.links.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-400 border border-dashed border-white/10 rounded-2xl">
                  {t.no_links}
                </div>
              ) : (
                profile.links.map((link, index) => (
                  <div
                    key={link.id}
                    className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3 relative group"
                  >
                    {/* Top Row: Icon + Title + Actions */}
                    <div className="flex items-center justify-between gap-2">
                      {/* Icon selector */}
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <select
                          value={link.icon}
                          onChange={(e) =>
                            updateLink(link.id, { icon: e.target.value as IconType })
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-neutral-900 border border-white/10 text-xs text-white font-medium focus:outline-none cursor-pointer"
                        >
                          {BRAND_OPTIONS.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.label}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          value={link.title}
                          onChange={(e) =>
                            updateLink(link.id, { title: e.target.value })
                          }
                          placeholder={t.link_title_placeholder}
                          className="flex-1 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white font-bold placeholder-neutral-500 focus:outline-none"
                        />
                      </div>

                      {/* Reorder and Delete controls */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveLink(index, 'up')}
                          disabled={index === 0}
                          className="p-1 rounded-lg text-neutral-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title={t.move_up}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveLink(index, 'down')}
                          disabled={index === profile.links.length - 1}
                          className="p-1 rounded-lg text-neutral-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title={t.move_down}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLink(link.id)}
                          className="p-1 rounded-lg text-rose-400 hover:text-rose-300 cursor-pointer"
                          title={t.delete_link}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Subtitle (Optional) */}
                    <div>
                      <input
                        type="text"
                        value={link.subtitle || ''}
                        onChange={(e) =>
                          updateLink(link.id, { subtitle: e.target.value })
                        }
                        placeholder={t.link_subtitle_placeholder}
                        className="w-full px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-neutral-300 placeholder-neutral-500 focus:outline-none"
                      />
                    </div>

                    {/* URL */}
                    <div>
                      <input
                        type="text"
                        value={link.url}
                        onChange={(e) =>
                          updateLink(link.id, { url: e.target.value })
                        }
                        placeholder={t.link_url_placeholder}
                        className="w-full px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-neutral-300 placeholder-neutral-500 focus:outline-none"
                      />
                    </div>

                    {/* Bottom Toggles: Shimmer + Active + Clicks */}
                    <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs text-neutral-400">
                      <div className="flex items-center gap-4">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!link.featured}
                            onChange={(e) =>
                              updateLink(link.id, { featured: e.target.checked })
                            }
                            className="w-3.5 h-3.5 accent-blue-500 rounded"
                          />
                          <span className="text-[11px] text-neutral-300">
                            {t.featured_highlight}
                          </span>
                        </label>

                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={link.active}
                            onChange={(e) =>
                              updateLink(link.id, { active: e.target.checked })
                            }
                            className="w-3.5 h-3.5 accent-blue-500 rounded"
                          />
                          <span className="text-[11px] text-neutral-300">
                            {t.active_toggle}
                          </span>
                        </label>
                      </div>

                      <div className="flex items-center gap-1 text-[11px] text-neutral-400 font-mono">
                        <MousePointerClick className="w-3 h-3" />
                        <span>{link.clicks || 0}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Live Interactive Smartphone Preview (Desktop Sticky) */}
        <div
          className={`lg:col-span-5 sticky top-24 ${
            activeTab === 'preview' ? 'block' : 'hidden lg:block'
          }`}
        >
          <LiveMobilePreview profile={profile} lang={lang} />
        </div>
      </div>

      {/* QR Code Sharing Modal */}
      <QRCodeModal
        isOpen={showQR}
        onClose={() => setShowQR(false)}
        profile={profile}
        url={publishedUrl || liveHref}
        lang={lang}
      />
    </div>
  );
};

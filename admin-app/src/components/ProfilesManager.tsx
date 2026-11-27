import React, { useState } from 'react';
import {
  ShieldCheck,
  Power,
  ExternalLink,
  Link2,
  Check,
  X,
  Eye,
  MousePointerClick,
} from './icons/LucideIcons';
import { adminTranslations } from '../translations';

interface ProfilesManagerProps {
  profiles: any[];
  pin: string;
  lang: 'en' | 'ar';
  onUpdated: () => void;
}

export const ProfilesManager: React.FC<ProfilesManagerProps> = ({
  profiles,
  pin,
  lang,
  onUpdated,
}) => {
  const t = adminTranslations[lang];
  const [selectedProfile, setSelectedProfile] = useState<any | null>(null);

  const handleToggleProfileStatus = async (username: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await fetch('/api/admin/toggle-profile-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({ username, status: nextStatus }),
      });
      if (res.ok) {
        onUpdated();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleBadge = async (username: string, currentVerified: boolean) => {
    try {
      const res = await fetch('/api/admin/toggle-verified', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({
          username,
          verified: !currentVerified,
          verifiedStyle: 'gold',
        }),
      });
      if (res.ok) {
        onUpdated();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleLink = async (linkId: string, currentActive: boolean) => {
    try {
      const res = await fetch('/api/admin/toggle-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({ linkId, active: !currentActive }),
      });
      if (res.ok) {
        if (selectedProfile) {
          setSelectedProfile((prev: any) => ({
            ...prev,
            links: prev.links.map((l: any) =>
              l.id === linkId ? { ...l, active: !currentActive } : l
            ),
          }));
        }
        onUpdated();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 sm:p-8 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-400" />
              <span>{t.profiles_title}</span>
            </h2>
            <p className="text-xs text-neutral-400 mt-1">{t.profiles_desc}</p>
          </div>
          <span className="text-xs text-neutral-400">
            {profiles.length} Profiles
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-white/10 text-neutral-400 uppercase tracking-wider">
                <th className="py-3 px-4">{t.profile_col}</th>
                <th className="py-3 px-4">{t.views_col}</th>
                <th className="py-3 px-4">{t.uniques_col}</th>
                <th className="py-3 px-4">{t.clicks_col}</th>
                <th className="py-3 px-4">{t.status_col}</th>
                <th className="py-3 px-4">{t.verified_col}</th>
                <th className="py-3 px-4 text-right">{t.actions_col}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {profiles.map((p) => {
                const isSuspended = p.status === 'suspended';

                return (
                  <tr key={p.username} className="hover:bg-white/5 transition-colors">
                    {/* Identity */}
                    <td className="py-3 px-4 font-bold text-white flex items-center gap-3">
                      <img
                        src={p.avatarUrl}
                        alt=""
                        className="w-8 h-8 rounded-full object-cover border border-white/20"
                      />
                      <div>
                        <div>{p.displayName}</div>
                        <div className="font-mono text-neutral-400 text-[11px]">
                          @{p.username}
                        </div>
                      </div>
                    </td>

                    {/* Views */}
                    <td className="py-3 px-4 font-mono font-bold text-purple-300">
                      {(p.views || 0).toLocaleString()}
                    </td>

                    {/* Uniques */}
                    <td className="py-3 px-4 font-mono font-bold text-emerald-300">
                      {(p.unique_visitors || 0).toLocaleString()}
                    </td>

                    {/* Clicks */}
                    <td className="py-3 px-4 font-mono font-bold text-amber-300">
                      {(p.totalClicks || 0).toLocaleString()}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          isSuspended
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        {isSuspended ? 'Suspended' : 'Live / Active'}
                      </span>
                    </td>

                    {/* Badge */}
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleBadge(p.username, p.verified)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                          p.verified
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}
                      >
                        {p.verified ? 'Verified' : 'Standard'}
                      </button>
                    </td>

                    {/* Actions: Stop/Start Switch + Social Links Modal + Direct Visit */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Stop / Start Switch */}
                        <button
                          onClick={() => handleToggleProfileStatus(p.username, p.status)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            isSuspended
                              ? 'bg-emerald-500 text-black hover:bg-emerald-400 shadow-md'
                              : 'bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/30'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{isSuspended ? t.activate_link : t.suspend_link}</span>
                        </button>

                        {/* Social Links Manager Drawer Button */}
                        <button
                          onClick={() => setSelectedProfile(p)}
                          className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border border-white/10 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Link2 className="w-3 h-3" />
                          <span>{p.linksCount}</span>
                        </button>

                        {/* Live Visit */}
                        <a
                          href={`/u/${p.username}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white border border-white/10"
                          title="View Live Link"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Social Links Drawer / Modal */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg p-6 rounded-3xl bg-[#121216] border border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Link2 className="w-5 h-5 text-blue-400" />
                <h3 className="text-sm font-bold text-white">
                  Social Links for @{selectedProfile.username}
                </h3>
              </div>
              <button
                onClick={() => setSelectedProfile(null)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto no-scrollbar">
              {(selectedProfile.links || []).map((link: any) => (
                <div
                  key={link.id}
                  className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white truncate">{link.title}</p>
                    <p className="text-[11px] font-mono text-neutral-400 truncate mt-0.5">
                      {link.url}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-neutral-500 font-mono">
                      <span>Clicks: {link.clicks || 0}</span>
                      {link.featured && <span className="text-amber-400">Featured</span>}
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleLink(link.id, link.active)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                      link.active
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {link.active ? 'Active' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() => setSelectedProfile(null)}
              className="w-full py-2.5 rounded-xl bg-white/10 text-white text-xs font-bold hover:bg-white/15 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

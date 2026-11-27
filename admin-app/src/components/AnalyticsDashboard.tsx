import React from 'react';
import {
  Eye,
  Users,
  MousePointerClick,
  Link2,
  KeyRound,
  ShieldCheck,
  BarChart3,
  ExternalLink,
} from './icons/LucideIcons';
import { adminTranslations } from '../translations';

interface AnalyticsDashboardProps {
  analytics: any;
  lang: 'en' | 'ar';
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  analytics,
  lang,
}) => {
  const t = adminTranslations[lang];
  if (!analytics) return null;

  const daily = analytics.dailyHistory || [];
  const maxViews = Math.max(...daily.map((d: any) => d.views || 0), 10);

  return (
    <div className="space-y-6">
      {/* 6 High-Impact Synchronized Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Stat 1: Total Project Views */}
        <div className="p-6 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t.total_project_views}</span>
            <Eye className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-3xl font-extrabold text-white">
            {(analytics.projectViews || 0).toLocaleString()}
          </p>
          <p className="text-[11px] text-neutral-400 mt-2">
            Total loads of main portal & builder
          </p>
        </div>

        {/* Stat 2: Unique Project Visitors */}
        <div className="p-6 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t.unique_project_visitors}</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-400">
            {(analytics.projectUniqueVisitors || 0).toLocaleString()}
          </p>
          <p className="text-[11px] text-neutral-400 mt-2">
            Accurate 24h fingerprint deduplication
          </p>
        </div>

        {/* Stat 3: Total Bio Link Visits */}
        <div className="p-6 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t.total_bio_visits}</span>
            <Link2 className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-3xl font-extrabold text-purple-400">
            {(analytics.totalBioViews || 0).toLocaleString()}
          </p>
          <p className="text-[11px] text-neutral-400 mt-2">
            Total hits across all /u/:username profiles
          </p>
        </div>

        {/* Stat 4: Total Social Clicks */}
        <div className="p-6 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t.total_social_clicks}</span>
            <MousePointerClick className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-3xl font-extrabold text-amber-400">
            {(analytics.totalClicks || 0).toLocaleString()}
          </p>
          <p className="text-[11px] text-neutral-400 mt-2">
            Real clicks across social platform buttons
          </p>
        </div>

        {/* Stat 5: Active vs Suspended Profiles */}
        <div className="p-6 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t.active_vs_suspended}</span>
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">
              {analytics.activeProfiles || 0}
            </span>
            <span className="text-xs text-neutral-400">active /</span>
            <span className="text-xl font-bold text-rose-400">
              {analytics.suspendedProfiles || 0}
            </span>
            <span className="text-xs text-neutral-400">paused</span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-2">
            Out of {analytics.totalProfiles || 0} total registered identities
          </p>
        </div>

        {/* Stat 6: Active VIP Codes */}
        <div className="p-6 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t.active_vip_count}</span>
            <KeyRound className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-3xl font-extrabold text-white">
            {analytics.activeVipCodes || 0}
            <span className="text-xs text-neutral-400 font-normal ml-1">
              / {analytics.totalVipCodes || 0} total
            </span>
          </p>
          <p className="text-[11px] text-neutral-400 mt-2">
            Invitation codes currently available for use
          </p>
        </div>
      </div>

      {/* 7-Day Activity SVG Visual Trend Chart */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm font-bold text-white tracking-tight uppercase">
              {t.live_traffic_chart}
            </h3>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
              <span className="text-neutral-300">Views</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              <span className="text-neutral-300">Uniques</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
              <span className="text-neutral-300">Clicks</span>
            </div>
          </div>
        </div>

        {/* SVG Rendered Bar Chart */}
        <div className="pt-4 h-56 flex items-end justify-between gap-2 sm:gap-4 px-2">
          {daily.map((item: any) => {
            const viewsHeight = Math.round(((item.views || 0) / maxViews) * 160);
            const uniquesHeight = Math.round(((item.uniques || 0) / maxViews) * 160);
            const clicksHeight = Math.round(((item.clicks || 0) / maxViews) * 160);

            return (
              <div key={item.date} className="flex-1 flex flex-col items-center gap-2 group">
                <div className="w-full flex items-end justify-center gap-1 h-44">
                  {/* Views Bar */}
                  <div
                    className="w-2.5 sm:w-3.5 bg-blue-500/80 hover:bg-blue-400 rounded-t-sm transition-all"
                    style={{ height: `${Math.max(viewsHeight, 6)}px` }}
                    title={`Views: ${item.views}`}
                  />
                  {/* Uniques Bar */}
                  <div
                    className="w-2.5 sm:w-3.5 bg-emerald-500/80 hover:bg-emerald-400 rounded-t-sm transition-all"
                    style={{ height: `${Math.max(uniquesHeight, 4)}px` }}
                    title={`Uniques: ${item.uniques}`}
                  />
                  {/* Clicks Bar */}
                  <div
                    className="w-2.5 sm:w-3.5 bg-amber-500/80 hover:bg-amber-400 rounded-t-sm transition-all"
                    style={{ height: `${Math.max(clicksHeight, 2)}px` }}
                    title={`Clicks: ${item.clicks}`}
                  />
                </div>
                <span className="text-[10px] font-mono text-neutral-400 truncate">
                  {item.date ? item.date.slice(5) : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Performing Bio Links */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 space-y-4">
        <h3 className="text-sm font-bold text-white tracking-tight uppercase">
          {t.top_profiles}
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-white/10 text-neutral-400 uppercase tracking-wider">
                <th className="py-2.5 px-4">Profile</th>
                <th className="py-2.5 px-4">Total Views</th>
                <th className="py-2.5 px-4">Link Clicks</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(analytics.topProfiles || []).map((p: any) => (
                <tr key={p.username} className="hover:bg-white/5">
                  <td className="py-3 px-4 font-bold text-white">
                    <div>{p.displayName}</div>
                    <div className="font-mono text-neutral-400 text-[11px]">@{p.username}</div>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-purple-300">
                    {p.views.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-amber-300">
                    {p.clicks.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        p.status === 'suspended'
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-emerald-500/20 text-emerald-400'
                      }`}
                    >
                      {p.status === 'suspended' ? 'Suspended' : 'Live'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <a
                      href={`/u/${p.username}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 inline-flex items-center text-neutral-300 hover:text-white"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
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

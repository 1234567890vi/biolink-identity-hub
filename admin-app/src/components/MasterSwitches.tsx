import React, { useState } from 'react';
import { Power, ShieldCheck, Check, RefreshCw } from './icons/LucideIcons';
import { adminTranslations } from '../translations';

interface MasterSwitchesProps {
  config: any;
  pin: string;
  lang: 'en' | 'ar';
  onUpdated: () => void;
}

export const MasterSwitches: React.FC<MasterSwitchesProps> = ({
  config,
  pin,
  lang,
  onUpdated,
}) => {
  const t = adminTranslations[lang];
  const [projectEnabled, setProjectEnabled] = useState<boolean>(config.project_enabled !== false);
  const [pauseLinksWhenStopped, setPauseLinksWhenStopped] = useState<boolean>(
    !!config.pause_links_when_project_stopped
  );
  const [allLinksEnabled, setAllLinksEnabled] = useState<boolean>(config.all_links_enabled !== false);
  const [msgEn, setMsgEn] = useState<string>(config.maintenance_message_en || '');
  const [msgAr, setMsgAr] = useState<string>(config.maintenance_message_ar || '');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaved(false);

    try {
      const res = await fetch('/api/admin/master-switches', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({
          project_enabled: projectEnabled,
          pause_links_when_project_stopped: pauseLinksWhenStopped,
          all_links_enabled: allLinksEnabled,
          maintenance_message_en: msgEn,
          maintenance_message_ar: msgAr,
        }),
      });

      if (res.ok) {
        setSaved(true);
        onUpdated();
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 sm:p-8 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Power className="w-5 h-5 text-amber-400" />
              <span>{t.master_switches_title}</span>
            </h2>
            <p className="text-xs text-neutral-400 mt-1">{t.master_switches_desc}</p>
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            className="px-5 py-2.5 rounded-2xl bg-white text-black font-extrabold text-xs hover:bg-neutral-200 transition-all cursor-pointer shadow-lg flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin text-black" />
            ) : saved ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{t.switches_saved}</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-black" />
                <span>{t.save_switches}</span>
              </>
            )}
          </button>
        </div>

        {/* Switch 1: Entire Platform Master Switch */}
        <div className="p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <div className="flex items-center gap-2 font-bold text-sm text-white">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  projectEnabled ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-rose-500'
                }`}
              />
              <span>{t.project_power}</span>
            </div>
            <p className="text-xs text-neutral-400">{t.project_power_desc}</p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={projectEnabled}
              onChange={(e) => setProjectEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-14 h-8 bg-neutral-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-6 peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500" />
          </label>
        </div>

        {/* Sub-toggle: Also pause /u/:username links */}
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-4 ml-0 sm:ml-6">
          <div className="space-y-0.5">
            <span className="text-xs font-semibold text-neutral-200">
              {t.pause_subtoggle}
            </span>
            <p className="text-[11px] text-neutral-400">{t.pause_subtoggle_desc}</p>
          </div>

          <input
            type="checkbox"
            checked={pauseLinksWhenStopped}
            onChange={(e) => setPauseLinksWhenStopped(e.target.checked)}
            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
          />
        </div>

        {/* Switch 2: Global Bio Links Master Switch */}
        <div className="p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <div className="flex items-center gap-2 font-bold text-sm text-white">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  allLinksEnabled ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-rose-500'
                }`}
              />
              <span>{t.links_power}</span>
            </div>
            <p className="text-xs text-neutral-400">{t.links_power_desc}</p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={allLinksEnabled}
              onChange={(e) => setAllLinksEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-14 h-8 bg-neutral-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-6 peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500" />
          </label>
        </div>

        {/* Maintenance Messages Form */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-bold text-neutral-300 mb-1.5">
              Maintenance Message (English)
            </label>
            <textarea
              rows={2}
              value={msgEn}
              onChange={(e) => setMsgEn(e.target.value)}
              placeholder="Platform is paused..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-300 mb-1.5">
              رسالة التوقف المؤقت (باللغة العربية)
            </label>
            <textarea
              rows={2}
              value={msgAr}
              onChange={(e) => setMsgAr(e.target.value)}
              placeholder="المنصة متوقفة مؤقتاً..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400 transition-colors"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { KeyRound, Plus, Copy, Check, Trash2, RefreshCw, AlertCircle, ShieldCheck } from './icons/LucideIcons';
import { adminTranslations } from '../translations';

interface VipManagerProps {
  vipCodes: any[];
  pin: string;
  lang: 'en' | 'ar';
  onUpdated: () => void;
}

export const VipManager: React.FC<VipManagerProps> = ({
  vipCodes,
  pin,
  lang,
  onUpdated,
}) => {
  const t = adminTranslations[lang];
  const [label, setLabel] = useState('');
  const [usageLimit, setUsageLimit] = useState<string>('1');
  const [customLimit, setCustomLimit] = useState<number>(5);
  const [expiration, setExpiration] = useState<string>('never');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [newlyCreatedCode, setNewlyCreatedCode] = useState<any | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);

    let hours: number | null = null;
    if (expiration === '24h') hours = 24;
    else if (expiration === '7d') hours = 168;
    else if (expiration === '30d') hours = 720;

    const limitVal =
      usageLimit === 'unlimited'
        ? -1
        : usageLimit === 'custom'
        ? Number(customLimit) || 5
        : 1;

    try {
      const res = await fetch('/api/admin/vip-codes/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({
          client_label: label,
          usage_limit: limitVal,
          expiration_hours: hours,
        }),
      });

      const data = await res.json();
      if (res.ok && data.vipCode) {
        setNewlyCreatedCode(data.vipCode);
        setLabel('');
        onUpdated();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleToggleStatus = async (code: string, newStatus: string) => {
    try {
      await fetch('/api/admin/vip-codes/toggle-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({ code, status: newStatus }),
      });
      onUpdated();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (code: string) => {
    if (!window.confirm(lang === 'ar' ? 'هل أنت متأكد من حذف هذا الكود نهائياً؟' : 'Permanently delete this VIP code?')) return;
    try {
      await fetch(`/api/admin/vip-codes/${encodeURIComponent(code)}`, {
        method: 'DELETE',
        headers: { 'x-admin-pin': pin },
      });
      onUpdated();
    } catch (err) {
      console.error(err);
    }
  };

  const getStatusBadge = (item: any) => {
    switch (item.status) {
      case 'active':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            Active
          </span>
        );
      case 'used':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
            Used
          </span>
        );
      case 'expired':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            Expired
          </span>
        );
      case 'revoked':
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
            Revoked
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Code Generator Form */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 space-y-5">
        <div className="pb-3 border-b border-white/10">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-amber-400" />
            <span>{t.vip_title}</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-1">{t.vip_desc}</p>
        </div>

        <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          {/* Label / Client Note */}
          <div className="sm:col-span-5">
            <label className="block text-xs font-bold text-neutral-300 mb-1.5">
              {t.client_label}
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={t.client_label_placeholder}
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* Usage Limit Selector */}
          <div className="sm:col-span-3">
            <label className="block text-xs font-bold text-neutral-300 mb-1.5">
              {t.usage_limit}
            </label>
            <select
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-900 border border-white/10 text-xs text-white font-medium focus:outline-none cursor-pointer"
            >
              <option value="1">{t.limit_single}</option>
              <option value="custom">{t.limit_custom}</option>
              <option value="unlimited">{t.limit_unlimited}</option>
            </select>
          </div>

          {/* Expiration Window */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-neutral-300 mb-1.5">
              {t.expiration}
            </label>
            <select
              value={expiration}
              onChange={(e) => setExpiration(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-900 border border-white/10 text-xs text-white font-medium focus:outline-none cursor-pointer"
            >
              <option value="never">{t.exp_never}</option>
              <option value="24h">{t.exp_24h}</option>
              <option value="7d">{t.exp_7d}</option>
              <option value="30d">{t.exp_30d}</option>
            </select>
          </div>

          {/* Submit Button */}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isGenerating}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-black font-extrabold text-xs hover:opacity-90 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg disabled:opacity-50"
            >
              {isGenerating ? (
                <RefreshCw className="w-4 h-4 animate-spin text-black" />
              ) : (
                <>
                  <Plus className="w-4 h-4 text-black" />
                  <span>{t.generate_code_btn}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Newly Created Code Highlight */}
        {newlyCreatedCode && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4 animate-in fade-in duration-200">
            <div className="flex items-center gap-3">
              <span className="text-xs text-amber-300 font-bold">New VIP Code:</span>
              <span className="font-mono text-base font-extrabold text-white tracking-widest px-2.5 py-1 bg-black/40 rounded-lg border border-amber-500/30">
                {newlyCreatedCode.code}
              </span>
            </div>
            <button
              onClick={() => handleCopy(newlyCreatedCode.code)}
              className="px-3.5 py-1.5 rounded-xl bg-white text-black font-bold text-xs flex items-center gap-1.5 hover:bg-neutral-100 transition-all cursor-pointer"
            >
              {copiedCode === newlyCreatedCode.code ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">{t.code_copied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* VIP Codes Table */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#121216]/80 backdrop-blur-xl border border-white/10 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white tracking-tight uppercase">
            Active VIP Pass Registry ({vipCodes.length})
          </h3>
          <span className="text-xs text-neutral-400">
            {vipCodes.filter((v) => v.status === 'active').length} Active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-white/10 text-neutral-400 uppercase tracking-wider">
                <th className="py-3 px-4">{t.code_table_code}</th>
                <th className="py-3 px-4">{t.code_table_client}</th>
                <th className="py-3 px-4">{t.code_table_usage}</th>
                <th className="py-3 px-4">{t.code_table_status}</th>
                <th className="py-3 px-4">Linked Profiles</th>
                <th className="py-3 px-4">{t.code_table_expires}</th>
                <th className="py-3 px-4 text-right">{t.code_table_actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {vipCodes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-neutral-500">
                    No VIP codes generated yet. Use the form above to generate one.
                  </td>
                </tr>
              ) : (
                vipCodes.map((item) => (
                  <tr key={item.code} className="hover:bg-white/5 transition-colors">
                    {/* Code & Copy */}
                    <td className="py-3.5 px-4 font-mono font-bold text-white tracking-wider flex items-center gap-2">
                      <span className="bg-black/30 px-2 py-0.5 rounded border border-white/10">
                        {item.code}
                      </span>
                      <button
                        onClick={() => handleCopy(item.code)}
                        className="p-1 rounded hover:bg-white/10 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                        title="Copy code"
                      >
                        {copiedCode === item.code ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </td>

                    {/* Client Label */}
                    <td className="py-3.5 px-4 text-neutral-300 font-medium">
                      {item.client_label || '-'}
                    </td>

                    {/* Usage */}
                    <td className="py-3.5 px-4 font-mono">
                      <span className="font-bold text-white">{item.times_used}</span>
                      <span className="text-neutral-500">
                        /{item.usage_limit < 0 ? 'Unlimited' : item.usage_limit}
                      </span>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4">{getStatusBadge(item)}</td>

                    {/* Linked Profiles */}
                    <td className="py-3.5 px-4 font-mono text-[11px] text-neutral-400">
                      {item.linked_profiles && item.linked_profiles.length > 0 ? (
                        item.linked_profiles.map((u: string) => (
                          <span
                            key={u}
                            className="inline-block px-1.5 py-0.5 rounded bg-white/5 border border-white/10 mr-1 text-blue-300"
                          >
                            @{u}
                          </span>
                        ))
                      ) : (
                        <span className="text-neutral-600">None</span>
                      )}
                    </td>

                    {/* Expiration */}
                    <td className="py-3.5 px-4 text-neutral-400 text-[11px]">
                      {item.expires_at ? new Date(item.expires_at).toLocaleDateString() : 'Never'}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.status === 'active' ? (
                          <button
                            onClick={() => handleToggleStatus(item.code, 'revoked')}
                            className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-semibold transition-all cursor-pointer"
                          >
                            {t.revoke}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleStatus(item.code, 'active')}
                            className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[11px] font-semibold transition-all cursor-pointer"
                          >
                            {t.activate}
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(item.code)}
                          className="p-1 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
                          title={t.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

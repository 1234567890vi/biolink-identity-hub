import React, { useState } from 'react';
import { KeyRound, Shield, Sparkles, AlertCircle, ArrowRight, Check } from './icons/LucideIcons';
import { translations } from '../translations';

interface VipGateModalProps {
  lang: 'en' | 'ar';
  onUnlocked: (token: string, vipInfo: any) => void;
}

export const VipGateModal: React.FC<VipGateModalProps> = ({ lang, onUnlocked }) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = translations[lang];

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/vip/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || (lang === 'ar' ? 'رمز الوصول غير صالح' : 'Invalid VIP Access Code'));
      }

      sessionStorage.setItem('biolink_vip_token', data.token);
      sessionStorage.setItem('biolink_vip_code', data.code);
      sessionStorage.setItem('biolink_vip_label', data.client_label || '');

      onUnlocked(data.token, data);
    } catch (err: any) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[75vh] flex items-center justify-center p-4">
      {/* 3D Glassmorphism VIP Gate Card */}
      <div className="relative w-full max-w-lg p-8 sm:p-10 rounded-3xl bg-[#121216]/85 backdrop-blur-2xl border border-white/15 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.08)] text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
        {/* Glow Accent */}
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-48 h-48 bg-gradient-to-tr from-blue-600/30 to-amber-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Vector Key / Shield Icon */}
        <div className="relative w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-amber-500/20 to-blue-500/20 border border-white/20 flex items-center justify-center text-amber-300 shadow-xl">
          <KeyRound className="w-8 h-8 text-amber-400" />
        </div>

        {/* Title & Description */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] font-bold text-amber-300 tracking-wider uppercase">
            <Sparkles className="w-3 h-3" />
            <span>{lang === 'ar' ? 'بوابة كبار الشخصيات' : 'VIP Access Only'}</span>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            {lang === 'ar' ? 'أدخل رمز الوصول الخاص بك' : 'Enter VIP Access Code'}
          </h2>

          <p className="text-xs text-neutral-300 max-w-sm mx-auto leading-relaxed">
            {lang === 'ar'
              ? 'إنشاء الروابط التعريفية وتخصيص السمات الفاخرة يتطلب دعوة وصول مسبقة أو رمز VIP ساري الصلاحية.'
              : 'Creating luxury digital identities and publishing bio links requires an invitation pass or authorized VIP Access Code.'}
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleVerify} className="space-y-4 pt-2">
          <div className="relative">
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setError(null);
              }}
              placeholder="VIP-XXXX-XXXX"
              maxLength={18}
              autoFocus
              className="w-full text-center tracking-widest text-lg font-mono font-bold py-3.5 px-4 rounded-2xl bg-white/5 border border-white/15 text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 transition-all uppercase selection:bg-amber-500"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-center gap-2 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-black font-extrabold text-xs tracking-wider uppercase hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer shadow-[0_10px_25px_-5px_rgba(245,158,11,0.4)] disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>{lang === 'ar' ? 'التحقق وفتح المحرر' : 'Unlock Bio Builder'}</span>
                <ArrowRight className="w-4 h-4 text-black" />
              </>
            )}
          </button>
        </form>

        {/* Bottom Note */}
        <div className="pt-2 border-t border-white/5 text-[11px] text-neutral-400 flex items-center justify-center gap-2">
          <Shield className="w-3.5 h-3.5 text-neutral-400" />
          <span>
            {lang === 'ar'
              ? 'الروابط المنشورة مسبقاً تظل متاحة عالمياً دون الحاجة لرمز.'
              : 'Already published links remain publicly accessible worldwide.'}
          </span>
        </div>
      </div>
    </div>
  );
};

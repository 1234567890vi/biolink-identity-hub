import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserX,
  Lock,
  KeyRound,
  RefreshCw,
  Power,
  Users,
} from './icons/LucideIcons';

interface SubAdmin {
  id: string;
  username: string;
  name: string;
  role: string;
  status: 'active' | 'suspended';
  permissions: {
    can_edit_switches: boolean;
    can_manage_vip: boolean;
    can_manage_profiles: boolean;
    can_view_analytics: boolean;
  };
  created_at: string;
}

interface SubAdminsManagerProps {
  pin: string;
  lang: 'en' | 'ar';
}

export const SubAdminsManager: React.FC<SubAdminsManagerProps> = ({ pin, lang }) => {
  const [subAdmins, setSubAdmins] = useState<SubAdmin[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchSubAdmins = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/sub-admins', {
        headers: { 'x-admin-pin': pin },
      });
      if (res.ok) {
        const data = await res.json();
        setSubAdmins(data);
      }
    } catch (e) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubAdmins();
  }, [pin]);

  const toggleStatus = async (admin: SubAdmin) => {
    const newStatus = admin.status === 'active' ? 'suspended' : 'active';
    setActionLoading(admin.id);
    try {
      const res = await fetch('/api/admin/sub-admins/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({
          id: admin.id,
          updates: { status: newStatus },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSubAdmins((prev) =>
          prev.map((sa) => (sa.id === admin.id ? data.sub_admin : sa))
        );
      }
    } finally {
      setActionLoading(null);
    }
  };

  const togglePermission = async (admin: SubAdmin, permKey: keyof SubAdmin['permissions']) => {
    const newPerms = {
      ...admin.permissions,
      [permKey]: !admin.permissions[permKey],
    };
    setActionLoading(`${admin.id}-${permKey}`);
    try {
      const res = await fetch('/api/admin/sub-admins/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({
          id: admin.id,
          updates: { permissions: newPerms },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSubAdmins((prev) =>
          prev.map((sa) => (sa.id === admin.id ? data.sub_admin : sa))
        );
      }
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold tracking-tight text-white">
              {lang === 'ar' ? 'إدارة المشرفين والصلاحيات الفورية' : 'Sub-Admins & Instant Permission Control'}
            </h2>
          </div>
          <p className="text-xs text-neutral-400">
            {lang === 'ar'
              ? 'تعديل أو تعليق أي مشرف ينعكس فوراً على شاشته المفتوحة دون الحاجة لتحديث الصفحة.'
              : 'Suspending or editing any sub-admin immediately locks or updates their active screen in real time.'}
          </p>
        </div>

        <button
          onClick={fetchSubAdmins}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-300 transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{lang === 'ar' ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {/* Sub-Admins Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {subAdmins.map((admin) => (
          <div
            key={admin.id}
            className={`p-6 rounded-3xl border transition-all duration-300 ${
              admin.status === 'suspended'
                ? 'bg-rose-950/20 border-rose-500/30'
                : 'bg-white/5 border-white/10 hover:border-white/20'
            }`}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-white">{admin.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider ${
                      admin.status === 'active'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {admin.status}
                  </span>
                </div>
                <span className="text-xs text-neutral-400 font-mono">@{admin.username}</span>
              </div>

              {/* Status Lock/Unlock Button */}
              <button
                onClick={() => toggleStatus(admin)}
                disabled={actionLoading === admin.id}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  admin.status === 'active'
                    ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                {admin.status === 'active' ? (
                  <>
                    <UserX className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'قفل المشرف' : 'Lockout'}</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تفعيل' : 'Unlock'}</span>
                  </>
                )}
              </button>
            </div>

            {/* Permission Toggles */}
            <div className="space-y-2.5 pt-3 border-t border-white/5">
              <span className="block text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                {lang === 'ar' ? 'صلاحيات المشرف' : 'Live Permissions'}
              </span>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { key: 'can_edit_switches', labelEn: 'Master Switches', labelAr: 'مفاتيح التشغيل' },
                  { key: 'can_manage_vip', labelEn: 'VIP Generator', labelAr: 'رموز VIP' },
                  { key: 'can_manage_profiles', labelEn: 'Manage Profiles', labelAr: 'إدارة الروابط' },
                  { key: 'can_view_analytics', labelEn: 'View Analytics', labelAr: 'عرض الإحصائيات' },
                ].map((perm) => {
                  const isEnabled = admin.permissions[perm.key as keyof SubAdmin['permissions']];
                  return (
                    <button
                      key={perm.key}
                      onClick={() => togglePermission(admin, perm.key as keyof SubAdmin['permissions'])}
                      className={`p-2 rounded-xl border text-start flex items-center justify-between transition-all cursor-pointer ${
                        isEnabled
                          ? 'bg-white/5 border-emerald-500/40 text-neutral-200'
                          : 'bg-black/30 border-white/5 text-neutral-400 line-through'
                      }`}
                    >
                      <span className="text-[11px] truncate">
                        {lang === 'ar' ? perm.labelAr : perm.labelEn}
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isEnabled ? 'bg-emerald-400' : 'bg-neutral-600'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

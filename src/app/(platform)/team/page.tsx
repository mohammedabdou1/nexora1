'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

const ROLES = ['Owner', 'CFO', 'Accountant', 'Auditor', 'Data Entry'] as const;
const PERMS = ['عرض', 'إنشاء', 'تعديل', 'اعتماد وترحيل', 'تصدير', 'إقفال فترة'];

export default function TeamPage() {
  const { state, updateState } = useNexoraState();
  const members = (state.teamMembers || []).filter((m) => m.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  function inviteMember(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('name') || '').trim();
    const email = String(fd.get('email') || '').trim();
    const role = String(fd.get('role') || 'Accountant') as (typeof ROLES)[number];
    if (!name || !email) return;

    updateState((prev) => ({
      ...prev,
      teamMembers: [...(prev.teamMembers || []), { id: 'USR-' + Date.now().toString().slice(-4), orgId: prev.activeOrgId, name, email, role }],
    }));
    setMsg(`✓ تم دعوة ${name} بدور ${role}`);
    e.currentTarget.reset();
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">👥 إدارة فريق العمل ومصفوفة الصلاحيات (RBAC)</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}

      <form onSubmit={inviteMember} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <input name="name" required placeholder="الاسم الكامل" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <input name="email" type="email" required placeholder="البريد الإلكتروني" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <select name="role" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">دعوة مستخدم</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">أعضاء الفريق ({members.length})</div>
        <table className="w-full min-w-[560px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الاسم</th><th className="p-3">البريد</th><th className="p-3">الدور</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {members.map((m) => (
              <tr key={m.id}><td className="p-3 font-bold">{m.name}</td><td className="p-3 font-mono">{m.email}</td><td className="p-3 font-mono font-bold text-emerald-500">{m.role}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">🛡️ مصفوفة الصلاحيات التفصيلية (RBAC Matrix)</div>
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الدور</th>{PERMS.map((p) => <th key={p} className="p-3">{p}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {ROLES.map((r) => (
              <tr key={r}>
                <td className="p-3 font-mono font-bold">{r}</td>
                {PERMS.map((p) => (
                  <td key={p} className="p-3 font-bold text-emerald-500">
                    {r === 'Owner' || (r === 'CFO' && p !== 'إقفال فترة') || (r === 'Accountant' && (p === 'عرض' || p === 'إنشاء' || p === 'تصدير')) || (r === 'Auditor' && (p === 'عرض' || p === 'تصدير')) || (r === 'Data Entry' && (p === 'عرض' || p === 'إنشاء')) ? '✓' : '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

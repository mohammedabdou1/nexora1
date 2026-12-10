'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, decimalSub } from '@/lib/decimal';

export default function BranchesPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const branches = (state.branches || []).filter((b) => b.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  function addBranch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('name') || '').trim();
    const type = String(fd.get('type') || 'Sales') as 'HQ' | 'Sales' | 'Factory' | 'Warehouse';
    const costCenter = String(fd.get('costCenter') || '').trim();
    if (!name) return;

    updateState((prev) => ({
      ...prev,
      branches: [...(prev.branches || []), { id: 'BR-' + Date.now().toString().slice(-4), orgId: prev.activeOrgId, name, type, costCenter: costCenter || name, cashAccount: '1101', revenue: 0, expense: 0 }],
    }));
    setMsg(`✓ تم إضافة الفرع: ${name}`);
    e.currentTarget.reset();
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🏢 إدارة الفروع والمستودعات ونقاط البيع</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}

      <form onSubmit={addBranch} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <input name="name" required placeholder="اسم الفرع" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <select name="type" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          <option value="HQ">الفرع الرئيسي</option><option value="Sales">فرع بيع</option><option value="Factory">مصنع</option><option value="Warehouse">مستودع</option>
        </select>
        <input name="costCenter" placeholder="مركز التكلفة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">إضافة فرع</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الفرع</th><th className="p-3">النوع</th><th className="p-3">مركز التكلفة</th><th className="p-3">الإيرادات</th><th className="p-3">المصروفات</th><th className="p-3">صافي الربحية</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {branches.map((b) => {
              const net = decimalSub(b.revenue, b.expense);
              return (
                <tr key={b.id}>
                  <td className="p-3 font-sans font-bold">{b.name}</td>
                  <td className="p-3 font-sans">{b.type}</td>
                  <td className="p-3 font-sans">{b.costCenter}</td>
                  <td className="p-3 text-emerald-500">{fmt(b.revenue)}</td>
                  <td className="p-3 text-rose-500">{fmt(b.expense)}</td>
                  <td className="p-3 font-bold text-sky-500">{fmt(net)} {org.baseCurrency}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { computeTrialBalance, useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function BudgetsPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const budgets = state.budgets.filter((b) => b.orgId === state.activeOrgId);
  const tb = computeTrialBalance(state);
  const actualExpense = tb.rows
    .filter((r) => r.account.type === 'Expense')
    .reduce((s, r) => s + r.closingBalance, 0);
  const [msg, setMsg] = useState('');

  function addBudget(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const costCenter = String(fd.get('costCenter') || '').trim();
    const allocated = parseFloat(String(fd.get('allocated') || '0'));
    if (!costCenter || allocated <= 0) return;

    updateState((prev) => ({
      ...prev,
      budgets: [...prev.budgets, { id: 'BDG-' + Date.now().toString().slice(-4), orgId: prev.activeOrgId, costCenter, period: org.selectedPeriod, allocated }],
    }));
    setMsg(`✓ تم إنشاء موازنة ${costCenter}`);
    e.currentTarget.reset();
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🎯 الموازنات التقديرية ومراكز التكلفة</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}

      <form onSubmit={addBudget} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <input name="costCenter" required placeholder="مركز التكلفة (مثلاً: التسويق)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <input name="allocated" type="number" step="0.01" required placeholder="الموازنة المعتمدة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">اعتماد الموازنة</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">مركز التكلفة</th><th className="p-3">الفترة</th><th className="p-3">المعتمد</th><th className="p-3">الفعلي</th><th className="p-3">نسبة الاستهلاك</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {budgets.map((b) => {
              const pct = b.allocated > 0 ? Math.round((actualExpense / b.allocated) * 100) : 0;
              return (
                <tr key={b.id}>
                  <td className="p-3 font-sans font-bold">{b.costCenter}</td>
                  <td className="p-3">{b.period}</td>
                  <td className="p-3">{fmt(b.allocated)} {org.baseCurrency}</td>
                  <td className="p-3">{fmt(actualExpense)} {org.baseCurrency}</td>
                  <td className={`p-3 font-bold ${pct >= 85 ? 'text-rose-500' : 'text-emerald-500'}`}>
                    {pct}% {pct >= 85 ? '⚠️ تجاوز 85%' : '✓ ضمن الحد'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

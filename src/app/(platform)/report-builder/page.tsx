'use client';

import { useState } from 'react';
import { computeTrialBalance, useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function ReportBuilderPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const tb = computeTrialBalance(state);
  const [accountType, setAccountType] = useState('All');
  const [tplName, setTplName] = useState('');

  const filtered = tb.rows.filter((r) => accountType === 'All' || r.account.type === accountType);

  function saveTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!tplName.trim()) return;
    updateState((prev) => ({
      ...prev,
      reportTemplates: [{ id: 'TPL-' + Date.now().toString().slice(-4), orgId: prev.activeOrgId, name: tplName.trim(), scope: accountType, comparePrev: true, compareBudget: true }, ...(prev.reportTemplates || [])],
    }));
    setTplName('');
  }

  function exportCsv() {
    const rows = [['الكود', 'الحساب', 'النوع', 'الرصيد الحالي']];
    filtered.forEach((r) => rows.push([r.account.code, r.account.nameAr, r.account.type, r.closingBalance.toFixed(2)]));
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `custom-report-${org.selectedPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">📐 منشئ التقارير المالية المخصصة</h1>
        <div className="no-print flex gap-2">
          <button onClick={exportCsv} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">📥 تصدير CSV</button>
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">🖨️ طباعة PDF</button>
        </div>
      </div>

      <form onSubmit={saveTemplate} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <select value={accountType} onChange={(e) => setAccountType(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          <option value="All">جميع الحسابات</option><option value="Asset">الأصول</option><option value="Liability">الالتزامات</option><option value="Revenue">الإيرادات</option><option value="Expense">المصروفات</option>
        </select>
        <input value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="اسم القالب لحفظه" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold">حفظ القالب</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الكود</th><th className="p-3">الحساب</th><th className="p-3">النوع</th><th className="p-3">الرصيد الحالي</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {filtered.map((r) => (
              <tr key={r.account.code}><td className="p-3 font-bold">{r.account.code}</td><td className="p-3 font-sans font-bold">{r.account.nameAr}</td><td className="p-3 font-sans">{r.account.type}</td><td className="p-3 text-emerald-500 font-bold">{fmt(r.closingBalance)} {org.baseCurrency}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

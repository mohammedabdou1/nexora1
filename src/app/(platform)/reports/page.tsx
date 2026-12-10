'use client';

import { useState } from 'react';
import { computeTrialBalance, useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';
import { computeStatementsFromBalances } from '@/modules/financial-reports';

export default function ReportsPage() {
  const { state } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const tb = computeTrialBalance(state);
  const fs = computeStatementsFromBalances(
    tb.rows.map((r) => ({
      code: r.account.code,
      nameAr: r.account.nameAr,
      type: r.account.type,
      normal: r.account.normal,
      closingBalance: BigInt(Math.round(r.closingBalance * 10000)),
    }))
  );
  const [selectedAcc, setSelectedAcc] = useState('1101');

  function exportCsv() {
    const rows = [['الكود', 'الحساب', 'افتتاحي مدين', 'افتتاحي دائن', 'حركة مدين', 'حركة دائن', 'ختامي مدين', 'ختامي دائن']];
    tb.rows.forEach((r) => {
      rows.push([
        r.account.code,
        r.account.nameAr,
        r.openDebit.toFixed(2),
        r.openCredit.toFixed(2),
        r.periodDebit.toFixed(2),
        r.periodCredit.toFixed(2),
        r.closeDebit.toFixed(2),
        r.closeCredit.toFixed(2),
      ]);
    });
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trial-balance-${org.selectedPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const accMovements = state.journalEntries
    .filter((j) => j.orgId === state.activeOrgId && j.status === 'Posted')
    .flatMap((j) => j.lines.filter((l) => l.accountCode === selectedAcc).map((l) => ({ ...l, date: j.date, desc: j.description, id: j.id })));

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">⚖️ ميزان المراجعة والقوائم المالية</h1>
          <p className="text-slate-500 mt-1">{org.name} — الفترة: {org.selectedPeriod}</p>
        </div>
        <div className="no-print flex gap-2">
          <button onClick={exportCsv} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">📥 تصدير CSV</button>
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">🖨️ طباعة / PDF</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400">توازن ميزان المراجعة</div>
          <div className={`text-sm font-extrabold font-mono mt-1 ${tb.isBalanced ? 'text-emerald-500' : 'text-rose-500'}`}>
            {tb.isBalanced ? '✓ متوازن (فرق 0.00)' : '⛔ غير متوازن'}
          </div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400">صافي الربح (قائمة الدخل)</div>
          <div className="text-sm font-extrabold font-mono text-sky-500 mt-1">{fmt(fs.netProfit)} {org.baseCurrency}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400">معادلة المركز المالي</div>
          <div className={`text-sm font-extrabold font-mono mt-1 ${fs.bsBalanced ? 'text-emerald-500' : 'text-rose-500'}`}>
            {fs.bsBalanced ? '✓ متوازنة (الأصول = الالتزامات + الملكية)' : '⛔ غير متوازنة'}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الكود</th><th className="p-3">الحساب</th><th className="p-3">افتتاحي</th><th className="p-3">حركة مدين</th><th className="p-3">حركة دائن</th><th className="p-3">ختامي مدين</th><th className="p-3">ختامي دائن</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {tb.rows.map((r) => (
              <tr key={r.account.code}>
                <td className="p-3 font-bold">{r.account.code}</td>
                <td className="p-3 font-sans font-bold">{r.account.nameAr}</td>
                <td className="p-3">{fmt(r.openDebit || r.openCredit)}</td>
                <td className="p-3">{fmt(r.periodDebit)}</td>
                <td className="p-3">{fmt(r.periodCredit)}</td>
                <td className="p-3 text-emerald-500">{fmt(r.closeDebit)}</td>
                <td className="p-3 text-sky-500">{fmt(r.closeCredit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-extrabold text-sm">📜 كشف حساب الأستاذ العام</span>
          <select value={selectedAcc} onChange={(e) => setSelectedAcc(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
            {state.accounts.map((a) => <option key={a.code} value={a.code}>{a.code} — {a.nameAr}</option>)}
          </select>
        </div>
        <table className="w-full min-w-[560px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-2.5">التاريخ</th><th className="p-2.5">القيد</th><th className="p-2.5">البيان</th><th className="p-2.5">مدين</th><th className="p-2.5">دائن</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {accMovements.length === 0 ? <tr><td colSpan={5} className="p-3 text-center text-slate-400 font-sans">لا توجد حركات مرحّلة لهذا الحساب</td></tr> : accMovements.map((m, i) => (
              <tr key={i}><td className="p-2.5">{m.date}</td><td className="p-2.5">{m.id}</td><td className="p-2.5 font-sans">{m.desc}</td><td className="p-2.5">{fmt(m.debit)}</td><td className="p-2.5">{fmt(m.credit)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

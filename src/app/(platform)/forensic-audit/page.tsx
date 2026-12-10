'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

const BENFORD_EXPECTED = [30.1, 17.6, 12.5, 9.7, 7.9, 6.7, 5.8, 5.1, 4.6];

export default function ForensicAuditPage() {
  const { state } = useNexoraState();
  const entries = state.journalEntries.filter((j) => j.orgId === state.activeOrgId);
  const [statuses, setStatuses] = useState<Record<string, 'review' | 'justified'>>({});

  const amounts = entries.flatMap((j) => j.lines.map((l) => l.debit || l.credit)).filter((a) => a > 0);
  const digitCounts = Array(9).fill(0) as number[];
  amounts.forEach((a) => {
    const first = parseInt(String(a).replace(/[^1-9]/g, '')[0] || '0', 10);
    if (first >= 1 && first <= 9) digitCounts[first - 1]++;
  });

  const roundEntries = entries.filter((j) => j.lines.some((l) => l.debit >= 1000 && l.debit % 1000 === 0));

  function exportForensicCsv() {
    const rows = [['القيد', 'التاريخ', 'البيان', 'الحالة الرقابية']];
    roundEntries.forEach((j) => rows.push([j.id, j.date, j.description, statuses[j.id] || 'مشتبه به (رقم دائري)']));
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forensic-audit.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">🕵️ التدقيق المالي الجنائي وكشف الشذوذ</h1>
        <button onClick={exportForensicCsv} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">📥 تصدير تقرير المراجعة (CSV)</button>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">📊 تحليل قانون بنفورد (Benford&apos;s Law — توزيع الرقم الأول)</div>
        <div className="grid grid-cols-3 sm:grid-cols-9 gap-2 text-center font-mono">
          {digitCounts.map((cnt, idx) => {
            const actualPct = amounts.length > 0 ? Math.round((cnt / amounts.length) * 100) : 0;
            return (
              <div key={idx} className="p-2 rounded-xl bg-slate-50 dark:bg-navy-950">
                <div className="font-bold text-sm">{idx + 1}</div>
                <div className="text-emerald-500">{actualPct}%</div>
                <div className="text-[10px] text-slate-400">متوقع {BENFORD_EXPECTED[idx]}%</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">🚨 قيود ذات أرقام دائرية متكررة ({roundEntries.length})</div>
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">القيد</th><th className="p-3">التاريخ</th><th className="p-3">البيان</th><th className="p-3">المبلغ</th><th className="p-3">الإجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {roundEntries.map((j) => (
              <tr key={j.id}>
                <td className="p-3 font-mono font-bold">{j.id}</td>
                <td className="p-3 font-mono">{j.date}</td>
                <td className="p-3">{j.description}</td>
                <td className="p-3 font-mono">{fmt(j.lines[0]?.debit || 0)}</td>
                <td className="p-3 space-x-1 space-x-reverse">
                  <button onClick={() => setStatuses((s) => ({ ...s, [j.id]: 'review' }))} className="px-2 py-1 rounded bg-amber-600 text-white font-bold">قيد الفحص</button>
                  <button onClick={() => setStatuses((s) => ({ ...s, [j.id]: 'justified' }))} className="px-2 py-1 rounded bg-emerald-600 text-white font-bold">مُبرر</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

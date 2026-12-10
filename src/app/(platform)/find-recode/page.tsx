'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function FindRecodePage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const [query, setQuery] = useState('');
  const [targetAcc, setTargetAcc] = useState('5201');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [msg, setMsg] = useState('');

  const entries = state.journalEntries.filter(
    (j) => j.orgId === state.activeOrgId && (!query.trim() || j.description.includes(query.trim()) || j.id.includes(query.trim()))
  );

  function executeBatchRecode() {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    if (selectedIds.length === 0) return setMsg('يرجى تحديد قيد واحد على الأقل');

    let draftUpdated = 0;
    let reclassCount = 0;
    const reclassEntries: typeof state.journalEntries = [];

    const nextEntries = state.journalEntries.map((j) => {
      if (!selectedIds.includes(j.id)) return j;
      if (j.status === 'Draft') {
        draftUpdated++;
        return { ...j, lines: j.lines.map((l, idx) => (idx === 0 ? { ...l, accountCode: targetAcc } : l)) };
      }
      if (j.status === 'Posted' && j.lines[0]) {
        reclassCount++;
        const amt = j.lines[0].debit || j.lines[0].credit;
        reclassEntries.push({
          id: 'JE-REC-' + Date.now().toString().slice(-4) + '-' + reclassCount,
          orgId: j.orgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `قيد إعادة تصنيف (Reclassification) لـ ${j.id} إلى حساب ${targetAcc}`,
          reference: j.id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: targetAcc, debit: amt, credit: 0 },
            { accountCode: j.lines[0].accountCode, debit: 0, credit: amt },
          ],
        });
      }
      return j;
    });

    updateState((prev) => ({ ...prev, journalEntries: [...reclassEntries, ...nextEntries] }));
    setSelectedIds([]);
    setMsg(`✓ تم تعديل ${draftUpdated} مسودة وتوليد ${reclassCount} قيد إعادة تصنيف متوازن للقيود المرحّلة`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🔎 البحث وإعادة الترميز الجماعي (Find & Recode)</h1>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="بحث في البيان أو رقم القيد..." className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <select value={targetAcc} onChange={(e) => setTargetAcc(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          {state.accounts.map((a) => <option key={a.code} value={a.code}>{a.code} — {a.nameAr}</option>)}
        </select>
        <button onClick={executeBatchRecode} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">تنفيذ إعادة الترميز ({selectedIds.length})</button>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">تحديد</th><th className="p-3">القيد</th><th className="p-3">البيان</th><th className="p-3">الحساب الأول</th><th className="p-3">المبلغ</th><th className="p-3">الحالة</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {entries.map((j) => (
              <tr key={j.id}>
                <td className="p-3"><input type="checkbox" checked={selectedIds.includes(j.id)} onChange={(e) => setSelectedIds((p) => e.target.checked ? [...p, j.id] : p.filter((x) => x !== j.id))} /></td>
                <td className="p-3 font-bold">{j.id}</td>
                <td className="p-3 font-sans">{j.description}</td>
                <td className="p-3">{j.lines[0]?.accountCode}</td>
                <td className="p-3">{fmt(j.lines[0]?.debit || j.lines[0]?.credit || 0)}</td>
                <td className="p-3 font-sans font-bold">{j.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

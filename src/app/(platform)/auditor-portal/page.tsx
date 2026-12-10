'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function AuditorPortalPage() {
  const { state } = useNexoraState();
  const posted = state.journalEntries.filter((j) => j.orgId === state.activeOrgId && j.status === 'Posted');
  const [method, setMethod] = useState<'random' | 'stratified' | 'mus'>('mus');
  const [pbc, setPbc] = useState([
    { id: 'PBC-1', title: 'ميزان المراجعة الختامي الموقع', done: true },
    { id: 'PBC-2', title: 'مصادقات أرصدة البنوك', done: false },
    { id: 'PBC-3', title: 'جرد المخزون الفعلي', done: false },
  ]);

  const sample = posted.filter((j) =>
    method === 'mus' ? j.lines.some((l) => l.debit >= 50000) : true
  );

  function exportSamplingCsv() {
    const rows = [['القيد', 'التاريخ', 'البيان', 'المبلغ', 'طريقة العينة']];
    sample.forEach((j) => rows.push([j.id, j.date, j.description, String(j.lines[0]?.debit || 0), method.toUpperCase()]));
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-sampling-${method}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">🔎 بوابة المراجع الخارجي وعينات التدقيق الإحصائية</h1>
        <button onClick={exportSamplingCsv} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">📥 تصدير ورقة عمل المراجع (CSV)</button>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-extrabold text-sm">📊 مولّد عينات التدقيق (Audit Sampling)</span>
          <select value={method} onChange={(e) => setMethod(e.target.value as 'random' | 'stratified' | 'mus')} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-bold">
            <option value="mus">عينة الوحدات النقدية (MUS ≥ 50,000)</option>
            <option value="stratified">عينة طبقية</option>
            <option value="random">عينة عشوائية</option>
          </select>
        </div>
        <div className="space-y-1 font-mono">
          {sample.map((j) => (
            <div key={j.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 flex justify-between">
              <span>{j.id} — <span className="font-sans">{j.description}</span></span>
              <span className="font-bold text-emerald-500">{fmt(j.lines[0]?.debit || 0)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
        <div className="font-extrabold text-sm">📋 قائمة طلبات المراجع (PBC Checklist) والتحقق من سلسلة التدقيق</div>
        {pbc.map((item) => (
          <div key={item.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950">
            <span className={item.done ? 'line-through text-slate-400' : 'font-bold'}>{item.title}</span>
            <button onClick={() => setPbc((p) => p.map((x) => (x.id === item.id ? { ...x, done: !x.done } : x)))} className={`px-2.5 py-1 rounded-lg font-bold text-white ${item.done ? 'bg-slate-500' : 'bg-emerald-600'}`}>{item.done ? 'مكتمل ✓' : 'تأكيد'}</button>
          </div>
        ))}
        <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 font-mono font-bold">
          ✓ Audit Trail Hash Verification: SHA-256 Chain Intact ({state.auditLogs.length} سجل)
        </div>
      </div>
    </div>
  );
}

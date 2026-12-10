'use client';

import { useState } from 'react';
import { EGYPTIAN_BANKS, useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function BankingPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const lines = state.bankLines.filter((l) => l.orgId === state.activeOrgId);
  const [bankTemplate, setBankTemplate] = useState('NBE');
  const [msg, setMsg] = useState('');

  const interBankCount = lines.filter((l) => l.desc.includes('تحويل بيني')).length;

  function importCsv(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const raw = String(fd.get('csvText') || '').trim();
    if (!raw) return;
    const rows = raw.split(/\r?\n/).filter(Boolean);
    const parsed = rows.map((r, i) => {
      const [date = '2026-12-10', desc = 'حركة بنكية', debit = '0', credit = '0'] = r.split(',').map((c) => c.trim());
      const amount = (parseFloat(credit) || 0) - (parseFloat(debit) || 0);
      return { id: 'STMT-' + Date.now().toString().slice(-4) + '-' + i, orgId: state.activeOrgId, date, desc, amount, currency: org.baseCurrency, status: 'Pending' as const, matchedRef: '' };
    });
    updateState((prev) => ({ ...prev, bankLines: [...parsed, ...prev.bankLines] }));
    setMsg(`✓ تم استيراد ${parsed.length} حركة بنكية`);
    e.currentTarget.reset();
  }

  function postBankFee(lineId: string) {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const line = lines.find((l) => l.id === lineId);
    if (!line || line.status === 'Matched') return;
    const absAmt = Math.abs(line.amount);
    const jeId = 'JE-BNK-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      bankLines: prev.bankLines.map((l) => (l.id === lineId ? { ...l, status: 'Matched', matchedRef: jeId } : l)),
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: line.date,
          period: org.selectedPeriod,
          description: line.desc,
          reference: line.id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: '5201', debit: absAmt, credit: 0 },
            { accountCode: '1101', debit: 0, credit: absAmt },
          ],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم ترحيل المصروف البنكي (${jeId})`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🏦 البنوك والتسوية البنكية</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}
      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="font-bold">قالب البنك:</span>
          <select value={bankTemplate} onChange={(e) => setBankTemplate(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-sans">
            {EGYPTIAN_BANKS.map((b) => <option key={b} value={b}>{b}</option>)}
            <option value="ENBD">الإمارات دبي الوطني (ENBD)</option>
            <option value="ADCB">بنك أبوظبي التجاري (ADCB)</option>
            <option value="FAB">بنك أبوظبي الأول (FAB)</option>
          </select>
        </div>
        <span className="text-sky-500 font-bold">🔄 كاشف التحويلات البينية: {interBankCount} حركة معزولة</span>
      </div>

      <form onSubmit={importCsv} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">📥 استيراد كشف حساب بنكي (التاريخ, البيان, مدين, دائن)</div>
        <textarea name="csvText" rows={3} placeholder="2026-12-10,عمولة تحويل بنكي,150,0" className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" dir="ltr" />
        <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold">استيراد الأسطر</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">التاريخ</th><th className="p-3">البيان</th><th className="p-3">المبلغ</th><th className="p-3">الحالة</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {lines.map((l) => (
              <tr key={l.id}>
                <td className="p-3">{l.date}</td>
                <td className="p-3 font-sans font-bold">{l.desc}</td>
                <td className={`p-3 font-bold ${l.amount < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{fmt(l.amount)} {l.currency}</td>
                <td className="p-3 font-sans">{l.status === 'Matched' ? `معتمد ومقفل (${l.matchedRef}) 🔒` : 'معلّق (1:1 / 1:N / N:1)'}</td>
                <td className="p-3 font-sans">{l.status !== 'Matched' ? <button onClick={() => postBankFee(l.id)} className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-bold">ترحيل واعتماد</button> : <span className="text-slate-400">مقفل</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

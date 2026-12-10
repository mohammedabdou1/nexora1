'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt, round2 } from '@/lib/decimal';

export default function ContractsPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const contracts = (state.contracts || []).filter((c) => c.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  function addContract(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const partyName = String(fd.get('partyName') || '').trim();
    const totalValue = parseFloat(String(fd.get('totalValue') || '0'));
    const months = parseInt(String(fd.get('months') || '12'), 10);
    const endDate = String(fd.get('endDate') || '2026-12-31');
    if (!partyName || totalValue <= 0 || months <= 0) return;

    const id = 'CNT-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      contracts: [{ id, orgId: prev.activeOrgId, partyName, totalValue, months, recognizedMonths: 0, lastRecognizedPeriod: '', endDate }, ...(prev.contracts || [])],
    }));
    setMsg(`✓ تم تسجيل العقد ${id}`);
    e.currentTarget.reset();
  }

  function recognizeMonthlyRevenue(cntId: string) {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const c = contracts.find((x) => x.id === cntId);
    if (!c) return;
    if (c.lastRecognizedPeriod === org.selectedPeriod) return setMsg(`⛔ تم الاعتراف بإيراد فترة ${org.selectedPeriod} لهذا العقد مسبقاً`);
    if (c.recognizedMonths >= c.months) return setMsg('تم الاعتراف بكامل قيمة العقد');

    const monthly = Number(fromScaledBigInt(round2(c.totalValue / c.months), 2));
    const jeId = 'JE-REV-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      contracts: (prev.contracts || []).map((x) =>
        x.id === cntId ? { ...x, recognizedMonths: x.recognizedMonths + 1, lastRecognizedPeriod: org.selectedPeriod } : x
      ),
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `اعتراف شهري بالإيراد (${c.id}) — ${c.partyName}`,
          reference: c.id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: '2110', debit: monthly, credit: 0 },
            { accountCode: '4101', debit: 0, credit: monthly },
          ],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم الاعتراف بالإيراد الشهري (${fmt(monthly)}) وترحيل القيد (${jeId})`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">📄 العقود والإيرادات المؤجلة (Revenue Recognition)</h1>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <form onSubmit={addContract} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <input name="partyName" required placeholder="اسم العميل" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <input name="totalValue" type="number" step="0.01" required placeholder="القيمة الإجمالية" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <input name="months" type="number" defaultValue={12} placeholder="المدة (شهور)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <input name="endDate" type="date" defaultValue="2026-12-31" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">إضافة عقد</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">العقد</th><th className="p-3">الطرف</th><th className="p-3">القيمة</th><th className="p-3">المعترف به</th><th className="p-3">الانتهاء</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {contracts.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-bold">{c.id}</td>
                <td className="p-3 font-sans font-bold">{c.partyName}</td>
                <td className="p-3">{fmt(c.totalValue)} {org.baseCurrency}</td>
                <td className="p-3">{c.recognizedMonths} / {c.months} شهر</td>
                <td className="p-3">{c.endDate}</td>
                <td className="p-3 font-sans">
                  <button onClick={() => recognizeMonthlyRevenue(c.id)} className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold">اعتراف شهري (2110 → 4101)</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

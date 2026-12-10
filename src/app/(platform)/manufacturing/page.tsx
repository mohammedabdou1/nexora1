'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function ManufacturingPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const boms = (state.boms || []).filter((b) => b.orgId === state.activeOrgId);
  const orders = (state.productionOrders || []).filter((o) => o.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  function advanceOrder(orderId: string, nextStatus: 'WIP' | 'Completed') {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const ord = orders.find((o) => o.id === orderId);
    if (!ord) return;

    const jeId = 'JE-MFG-' + Date.now().toString().slice(-4);
    const lines = nextStatus === 'WIP'
      ? [{ accountCode: '1125', debit: ord.totalCost, credit: 0 }, { accountCode: '1120', debit: 0, credit: ord.totalCost }]
      : [{ accountCode: '1120', debit: ord.totalCost, credit: 0 }, { accountCode: '1125', debit: 0, credit: ord.totalCost }];

    updateState((prev) => ({
      ...prev,
      productionOrders: (prev.productionOrders || []).map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)),
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `${nextStatus === 'WIP' ? 'سحب مواد للتشغيل' : 'إقفال أمر تصنيع تام'} (${ord.id}) — ${ord.productName}`,
          reference: ord.id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines,
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم تحديث أمر التصنيع ${ord.id} إلى ${nextStatus} وترحيل القيد (${jeId})`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🏭 التكاليف الصناعية وقوائم المواد (BOM)</h1>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
        <div className="font-extrabold text-sm">📋 قوائم المواد (BOM)</div>
        {boms.map((b) => (
          <div key={b.id} className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 flex justify-between font-mono">
            <span className="font-sans font-bold">{b.productName}</span>
            <span>مواد: {fmt(b.rawMaterialCost)} + تشغيل: {fmt(b.laborCost)} = {fmt(b.rawMaterialCost + b.laborCost)} {org.baseCurrency}</span>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">⚙️ أوامر التشغيل والإنتاج</div>
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الأمر</th><th className="p-3">المنتج</th><th className="p-3">الكمية</th><th className="p-3">التكلفة</th><th className="p-3">الحالة</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="p-3 font-bold">{o.id}</td>
                <td className="p-3 font-sans font-bold">{o.productName}</td>
                <td className="p-3">{o.qty}</td>
                <td className="p-3">{fmt(o.totalCost)} {org.baseCurrency}</td>
                <td className="p-3 font-sans font-bold">{o.status}</td>
                <td className="p-3 font-sans">
                  {o.status === 'Open' && <button onClick={() => advanceOrder(o.id, 'WIP')} className="px-3 py-1 rounded-lg bg-amber-600 text-white font-bold">سحب مواد (1120 → 1125)</button>}
                  {o.status === 'WIP' && <button onClick={() => advanceOrder(o.id, 'Completed')} className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold">إقفال تام (1125 → 1120)</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

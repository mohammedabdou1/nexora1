'use client';

import { use } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function ExternalPortalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { state } = useNexoraState();
  const partyInvoices = state.invoices.filter((i) => i.orgId === state.activeOrgId);
  const partyCheques = (state.cheques || []).filter((c) => c.orgId === state.activeOrgId);

  function exportPortalCsv() {
    const rows = [['الفاتورة', 'الإجمالي', 'المحصّل', 'الحالة']];
    partyInvoices.forEach((i) => rows.push([i.id, i.totalAmount.toFixed(2), i.paidAmount.toFixed(2), i.status]));
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portal-statement-${token}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen p-4 md:p-8 max-w-4xl mx-auto space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-nexora-emerald">بوابة العميل الخارجية (للقراءة فقط)</h1>
          <p className="text-slate-500 mt-1 font-mono">رمز الوصول: {token}</p>
        </div>
        <button onClick={exportPortalCsv} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">📥 تحميل كشف الحساب (CSV)</button>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">الفواتير</div>
        <table className="w-full min-w-[560px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الفاتورة</th><th className="p-3">الإجمالي</th><th className="p-3">المحصّل</th><th className="p-3">الحالة</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {partyInvoices.map((i) => (
              <tr key={i.id}><td className="p-3 font-bold">{i.id}</td><td className="p-3">{fmt(i.totalAmount)} {i.currency}</td><td className="p-3">{fmt(i.paidAmount)}</td><td className="p-3 font-sans">{i.status}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">الشيكات المقدمة</div>
        <table className="w-full min-w-[560px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">رقم الشيك</th><th className="p-3">الاستحقاق</th><th className="p-3">المبلغ</th><th className="p-3">الحالة</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {partyCheques.map((c) => (
              <tr key={c.id}><td className="p-3 font-bold">{c.chequeNo}</td><td className="p-3">{c.dueDate}</td><td className="p-3">{fmt(c.amount)} {c.currency}</td><td className="p-3 font-sans">{c.status}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

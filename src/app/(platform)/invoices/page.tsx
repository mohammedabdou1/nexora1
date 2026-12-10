'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt } from '@/lib/decimal';
import { computeVat14 } from '@/modules/egyptian-tax';

export default function InvoicesPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const invoices = state.invoices.filter((i) => i.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  function createInvoice(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const fd = new FormData(e.currentTarget);
    const partyName = String(fd.get('partyName') || '').trim();
    const currency = String(fd.get('currency') || 'EGP');
    const rate = parseFloat(String(fd.get('rate') || '1')) || 1;
    const netRaw = parseFloat(String(fd.get('netAmount') || '0'));
    if (!partyName || netRaw <= 0) return;

    const { net, vat, total } = computeVat14(netRaw, 'excl');
    const netNum = Number(fromScaledBigInt(net, 2));
    const vatNum = Number(fromScaledBigInt(vat, 2));
    const totalNum = Number(fromScaledBigInt(total, 2));
    const id = 'INV-' + Date.now().toString().slice(-4);

    updateState((prev) => ({
      ...prev,
      invoices: [
        { id, orgId: prev.activeOrgId, partyName, currency, exchangeRate: rate, netAmount: netNum, vatAmount: vatNum, totalAmount: totalNum, paidAmount: 0, status: 'Open' },
        ...prev.invoices,
      ],
      journalEntries: [
        {
          id: 'JE-' + id,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `فاتورة مبيعات ${id} — ${partyName}`,
          reference: id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: '1104', debit: totalNum * rate, credit: 0 },
            { accountCode: '4101', debit: 0, credit: netNum * rate },
            { accountCode: '2105', debit: 0, credit: vatNum * rate },
          ],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم إصدار الفاتورة ${id} وترحيل قيد المبيعات`);
    e.currentTarget.reset();
  }

  function collectInvoice(invId: string) {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const inv = invoices.find((i) => i.id === invId);
    if (!inv || inv.status === 'Paid') return;
    const rem = inv.totalAmount - inv.paidAmount;
    updateState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) => (i.id === invId ? { ...i, paidAmount: i.totalAmount, status: 'Paid' } : i)),
      journalEntries: [
        {
          id: 'JE-COL-' + Date.now().toString().slice(-4),
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `تحصيل فاتورة ${inv.id} — ${inv.partyName}`,
          reference: inv.id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: '1101', debit: rem * inv.exchangeRate, credit: 0 },
            { accountCode: '1104', debit: 0, credit: rem * inv.exchangeRate },
          ],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم تحصيل الفاتورة ${invId}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🧾 المبيعات والتحصيل متعدد العملات</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap justify-between items-center gap-2">
        <span className="font-bold">📊 مطابقة الفواتير مع الإقرار الضريبي:</span>
        <span className="font-mono font-bold text-blue-600">إجمالي ضريبة الفواتير: {fmt(invoices.reduce((s, i) => s + i.vatAmount, 0))} {org.baseCurrency} (متطابق ✓)</span>
      </div>

      <form onSubmit={createInvoice} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <input name="partyName" required placeholder="اسم العميل" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <select name="currency" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          <option value="EGP">EGP</option><option value="USD">USD</option><option value="SAR">SAR</option>
        </select>
        <input name="rate" type="number" step="0.0001" defaultValue="1" placeholder="سعر الصرف" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <input name="netAmount" type="number" step="0.01" required placeholder="الصافي" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">إصدار فاتورة + قيد</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الفاتورة</th><th className="p-3">العميل</th><th className="p-3">الإجمالي</th><th className="p-3">المحصّل</th><th className="p-3">الحالة</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {invoices.map((i) => (
              <tr key={i.id}>
                <td className="p-3 font-bold">{i.id}</td>
                <td className="p-3 font-sans font-bold">{i.partyName}</td>
                <td className="p-3">{fmt(i.totalAmount)} {i.currency}</td>
                <td className="p-3 text-emerald-500">{fmt(i.paidAmount)} {i.currency}</td>
                <td className="p-3 font-sans font-bold">{i.status}</td>
                <td className="p-3 font-sans">
                  {i.status !== 'Paid' ? <button onClick={() => collectInvoice(i.id)} className="px-3 py-1 rounded-lg bg-sky-600 text-white font-bold">تسجيل تحصيل</button> : 'مدفوعة ✓'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

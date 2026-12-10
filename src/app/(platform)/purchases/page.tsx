'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt } from '@/lib/decimal';
import { computeForm41Wht, computeVat14 } from '@/modules/egyptian-tax';

export default function PurchasesPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const suppliers = state.suppliers.filter((s) => s.orgId === state.activeOrgId);
  const pos = state.purchaseOrders.filter((p) => p.orgId === state.activeOrgId);
  const [selectedSupplierId, setSelectedSupplierId] = useState(suppliers[0]?.id || '');
  const [selectedPos, setSelectedPos] = useState<string[]>([]);
  const [msg, setMsg] = useState('');

  function batchSupplierPayment() {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    if (selectedPos.length === 0) return setMsg('يرجى تحديد أمر شراء/فاتورة واحدة على الأقل');
    const total = pos.filter((p) => selectedPos.includes(p.id)).reduce((s, p) => s + p.qty * p.unitPrice, 0);
    const jeId = 'JE-BATCH-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `ملف دفع بنكي مجمع للموردين (${selectedPos.length} فواتير)`,
          reference: jeId,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [{ accountCode: '2101', debit: total, credit: 0 }, { accountCode: '1101', debit: 0, credit: total }],
        },
        ...prev.journalEntries,
      ],
    }));
    setSelectedPos([]);
    setMsg(`✓ تم توليد ملف الدفع البنكي المجمع وترحيل القيد (${jeId}) بقيمة ${fmt(total)}`);
  }

  function createPo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const supplierId = String(fd.get('supplierId') || '');
    const qty = parseInt(String(fd.get('qty') || '1'), 10);
    const unitPrice = parseFloat(String(fd.get('unitPrice') || '0'));
    const sup = suppliers.find((s) => s.id === supplierId);
    if (!sup || qty <= 0 || unitPrice <= 0) return;

    const id = 'PO-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      purchaseOrders: [{ id, orgId: prev.activeOrgId, supplierId: sup.id, supplierName: sup.nameAr, qty, unitPrice, grnQty: 0, billed: false }, ...prev.purchaseOrders],
    }));
    setMsg(`✓ تم إنشاء أمر الشراء ${id}`);
    e.currentTarget.reset();
  }

  function recordGrn(poId: string) {
    updateState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) => (p.id === poId ? { ...p, grnQty: p.qty } : p)),
    }));
    setMsg(`✓ تم تسجيل إذن الاستلام المخزني (GRN) لـ ${poId}`);
  }

  function convertToBill(poId: string) {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const po = pos.find((p) => p.id === poId);
    if (!po || po.billed) return;
    if (po.grnQty !== po.qty) return setMsg('⛔ فشل المطابقة الثلاثية: يجب استلام الكمية كاملة (GRN) أولاً');

    const sup = suppliers.find((s) => s.id === po.supplierId);
    const whtRate = sup ? sup.whtRate : 1;
    const netRaw = po.qty * po.unitPrice;
    const { net, vat } = computeVat14(netRaw, 'excl');
    const { whtAmount } = computeForm41Wht(net, whtRate);

    const n = Number(fromScaledBigInt(net, 2));
    const v = Number(fromScaledBigInt(vat, 2));
    const w = Number(fromScaledBigInt(whtAmount, 2));
    const payable = n + v - w;
    const jeId = 'JE-BILL-' + Date.now().toString().slice(-4);

    updateState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) => (p.id === poId ? { ...p, billed: true } : p)),
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `فاتورة مشتريات (مطابقة ثلاثية ${po.id}) — ${po.supplierName}`,
          reference: po.id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: '5201', debit: n, credit: 0 },
            { accountCode: '1108', debit: v, credit: 0 },
            { accountCode: '2106', debit: 0, credit: w },
            { accountCode: '2101', debit: 0, credit: payable },
          ],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تمت المطابقة الثلاثية وترحيل فاتورة المشتريات (${jeId})`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🛒 المشتريات والمطابقة الثلاثية (PO → GRN → Bill)</h1>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}
      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-bold">
        📝 ملاحظات سير العمل الدائمة للمورد ({suppliers.find((s) => s.id === selectedSupplierId)?.nameAr || 'المورد'}): تتضمن رسوم شحن غير خاضعة للضريبة — استخراج السطور التفصيلي مفعّل.
      </div>

      <form onSubmit={createPo} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <select name="supplierId" value={selectedSupplierId} onChange={(e) => setSelectedSupplierId(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.nameAr} ({s.whtRate}%)</option>)}
        </select>
        <input name="qty" type="number" min={1} defaultValue={10} placeholder="الكمية" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <input name="unitPrice" type="number" step="0.01" defaultValue={1000} placeholder="سعر الوحدة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">إنشاء أمر شراء (PO)</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <span className="font-extrabold">أوامر الشراء وفواتير الموردين</span>
          <button onClick={batchSupplierPayment} className="px-3 py-1.5 rounded-xl bg-sky-600 text-white font-bold">💳 ملف الدفع البنكي المجمع ({selectedPos.length})</button>
        </div>
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">تحديد</th><th className="p-3">أمر الشراء</th><th className="p-3">المورد</th><th className="p-3">الكمية / المستلم</th><th className="p-3">الإجمالي الصافي</th><th className="p-3">الإجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {pos.map((p) => (
              <tr key={p.id}>
                <td className="p-3"><input type="checkbox" checked={selectedPos.includes(p.id)} onChange={(e) => setSelectedPos((prev) => e.target.checked ? [...prev, p.id] : prev.filter((x) => x !== p.id))} /></td>
                <td className="p-3 font-bold">{p.id}</td>
                <td className="p-3 font-sans font-bold">{p.supplierName}</td>
                <td className="p-3">{p.qty} / {p.grnQty}</td>
                <td className="p-3">{fmt(p.qty * p.unitPrice)} {org.baseCurrency}</td>
                <td className="p-3 font-sans space-x-1 space-x-reverse">
                  {p.grnQty < p.qty && <button onClick={() => recordGrn(p.id)} className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold">تسجيل GRN</button>}
                  {!p.billed ? <button onClick={() => convertToBill(p.id)} className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">مطابقة وفوترة</button> : <span className="text-emerald-500 font-bold">مفوتر ✓</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

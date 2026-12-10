'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function CrmPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const customers = state.customers.filter((c) => c.orgId === state.activeOrgId);
  const suppliers = state.suppliers.filter((s) => s.orgId === state.activeOrgId);
  const [selectedClient, setSelectedClient] = useState<string | null>(customers[0]?.id || null);
  const [msg, setMsg] = useState('');

  const taxRegex = org.country === 'AE' ? /^\d{15}$/ : /^\d{9}$/;
  const taxHint = org.country === 'AE' ? '15 رقماً (TRN الإماراتي)' : '9 أرقام (مصر)';

  function addCustomer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const nameAr = String(fd.get('nameAr') || '').trim();
    const taxId = String(fd.get('taxId') || '').trim();
    const creditLimit = parseFloat(String(fd.get('creditLimit') || '100000'));
    const paymentTermsDays = parseInt(String(fd.get('paymentTermsDays') || '30'), 10);

    if (!taxRegex.test(taxId)) return setMsg(`⛔ الرقم الضريبي يجب أن يكون ${taxHint}`);
    if (customers.some((c) => c.taxId === taxId)) return setMsg('⛔ الرقم الضريبي مسجل مسبقاً لعميل آخر');

    updateState((prev) => ({
      ...prev,
      customers: [...prev.customers, { id: 'CUST-' + Date.now().toString().slice(-4), orgId: prev.activeOrgId, nameAr, taxId, creditLimit, paymentTermsDays, balance: 0 }],
    }));
    setMsg(`✓ تم إضافة العميل ${nameAr}`);
    e.currentTarget.reset();
  }

  function addSupplier(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const nameAr = String(fd.get('nameAr') || '').trim();
    const taxId = String(fd.get('taxId') || '').trim();
    const whtRate = parseInt(String(fd.get('whtRate') || '1'), 10) as 1 | 3 | 5;

    if (!taxRegex.test(taxId)) return setMsg(`⛔ الرقم الضريبي يجب أن يكون ${taxHint}`);
    if (suppliers.some((s) => s.taxId === taxId)) return setMsg('⛔ الرقم الضريبي مسجل مسبقاً لمورد آخر');

    updateState((prev) => ({
      ...prev,
      suppliers: [...prev.suppliers, { id: 'SUP-' + Date.now().toString().slice(-4), orgId: prev.activeOrgId, nameAr, taxId, whtRate, balance: 0 }],
    }));
    setMsg(`✓ تم إضافة المورد ${nameAr}`);
    e.currentTarget.reset();
  }

  function exportAgingCsv() {
    const rows = [['العميل', 'الرقم الضريبي', 'الرصيد', '0-30 يوم', '31-60 يوم', '61-90 يوم', '+90 يوم']];
    customers.forEach((c) => rows.push([c.nameAr, c.taxId, c.balance.toFixed(2), c.balance.toFixed(2), '0.00', '0.00', '0.00']));
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aging-report-${org.selectedPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">👥 العملاء والموردون وأعمار الديون</h1>
          <p className="text-slate-500 mt-1">التحقق من الرقم الضريبي ({taxHint})، الحد الائتماني، وتقرير أعمار الديون.</p>
        </div>
        <button onClick={exportAgingCsv} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">📥 تصدير أعمار الديون (CSV)</button>
      </div>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={addCustomer} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">➕ إضافة عميل</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input name="nameAr" required placeholder="اسم العميل" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
            <input name="taxId" required placeholder={`الرقم الضريبي (${taxHint})`} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <input name="creditLimit" type="number" defaultValue={500000} placeholder="الحد الائتماني" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <input name="paymentTermsDays" type="number" defaultValue={30} placeholder="أيام السداد" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
          </div>
          <button type="submit" className="w-full py-2 rounded-xl bg-emerald-600 text-white font-bold">حفظ العميل</button>
        </form>

        <form onSubmit={addSupplier} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">➕ إضافة مورد</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input name="nameAr" required placeholder="اسم المورد" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
            <input name="taxId" required placeholder={`الرقم الضريبي (${taxHint})`} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <select name="whtRate" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
              <option value="1">خصم 1%</option><option value="3">خصم 3%</option><option value="5">خصم 5%</option>
            </select>
          </div>
          <button type="submit" className="w-full py-2 rounded-xl bg-indigo-600 text-white font-bold">حفظ المورد</button>
        </form>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-extrabold text-sm">🌐 ملف العميل الموحد (Client 360° View) وقائمة تأسيس العميل</div>
          <select value={selectedClient || ''} onChange={(e) => setSelectedClient(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-bold">
            {customers.map((c) => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950">السجل التجاري: <span className="font-mono font-bold">CR-99812 (ساري حتى 2028)</span></div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950">التصنيف الضريبي: <span className="font-bold text-emerald-500">{org.country === 'AE' ? 'خاضع VAT 5% + ضريبة شركات 9%' : 'مسجل ETA + مأمورية كبار الممولين'}</span></div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950">فريق الملف (SLA): <span className="font-bold">أحمد (محاسب) · سارة (مراجع)</span></div>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] font-bold text-emerald-500">
          <span>✓ البطاقة الضريبية</span><span>✓ السجل التجاري</span><span>✓ عقد التأسيس</span><span>✓ التوكيل الضريبي</span><span>✓ ميزان المراجعة الافتتاحي</span>
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">📊 تقرير أعمار الديون (Aging Report — العملاء)</div>
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">العميل</th><th className="p-3">الرقم الضريبي</th><th className="p-3">الحد الائتماني</th><th className="p-3">0-30 يوم</th><th className="p-3">31-60 يوم</th><th className="p-3">61-90 يوم</th><th className="p-3">+90 يوم</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-sans font-bold">{c.nameAr}</td>
                <td className="p-3">{c.taxId}</td>
                <td className="p-3">{fmt(c.creditLimit)}</td>
                <td className="p-3 text-emerald-500 font-bold">{fmt(c.balance)}</td>
                <td className="p-3">0.00</td>
                <td className="p-3">0.00</td>
                <td className="p-3">0.00</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

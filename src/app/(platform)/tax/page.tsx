'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt } from '@/lib/decimal';
import { computeForm41Wht, computeVat14 } from '@/modules/egyptian-tax';

export default function TaxPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const whtTxs = state.whtTransactions.filter((t) => t.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  function handleVatSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const fd = new FormData(e.currentTarget);
    const txType = String(fd.get('txType') || 'sales');
    const priceMode = String(fd.get('priceMode') || 'excl') as 'excl' | 'incl';
    const amount = parseFloat(String(fd.get('amount') || '0'));
    if (amount <= 0) return;

    const { net, vat, total } = computeVat14(amount, priceMode);
    const n = Number(fromScaledBigInt(net, 2));
    const v = Number(fromScaledBigInt(vat, 2));
    const t = Number(fromScaledBigInt(total, 2));
    const id = 'JE-VAT-' + Date.now().toString().slice(-4);

    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: txType === 'sales' ? 'قيد مبيعات VAT 14%' : 'قيد مشتريات VAT 14%',
          reference: id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: txType === 'sales'
            ? [{ accountCode: '1104', debit: t, credit: 0 }, { accountCode: '4101', debit: 0, credit: n }, { accountCode: '2105', debit: 0, credit: v }]
            : [{ accountCode: '5201', debit: n, credit: 0 }, { accountCode: '1108', debit: v, credit: 0 }, { accountCode: '2101', debit: 0, credit: t }],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم ترحيل قيد VAT (${id}) — الضريبة: ${fmt(v)}`);
    e.currentTarget.reset();
  }

  function handleWhtSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const fd = new FormData(e.currentTarget);
    const supplierName = String(fd.get('supplierName') || '').trim();
    const supplierTaxId = String(fd.get('supplierTaxId') || '').trim();
    const rate = parseInt(String(fd.get('rate') || '1'), 10) as 1 | 3 | 5;
    const netRaw = parseFloat(String(fd.get('netAmount') || '0'));
    if (!/^\d{9}$/.test(supplierTaxId)) return setMsg('⛔ الرقم الضريبي يجب أن يكون 9 أرقام');
    if (!supplierName || netRaw <= 0) return;

    const { netAmount, whtAmount, payableToSupplier } = computeForm41Wht(netRaw, rate);
    const id = 'WHT-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      whtTransactions: [
        {
          id,
          orgId: prev.activeOrgId,
          period: org.selectedPeriod,
          date: '2026-12-10',
          supplierName,
          supplierTaxId,
          rate,
          netAmount: Number(fromScaledBigInt(netAmount, 2)),
          whtAmount: Number(fromScaledBigInt(whtAmount, 2)),
          payableToSupplier: Number(fromScaledBigInt(payableToSupplier, 2)),
          journalId: null,
        },
        ...prev.whtTransactions,
      ],
    }));
    setMsg(`✓ تم تسجيل معاملة نموذج 41 (${id})`);
    e.currentTarget.reset();
  }

  function exportForm41Csv() {
    const rows = [['المعرف', 'المورد', 'الرقم الضريبي', 'النسبة %', 'الصافي', 'المستقطع', 'المستحق للمورد']];
    whtTxs.forEach((t) => rows.push([t.id, t.supplierName, t.supplierTaxId, String(t.rate), t.netAmount.toFixed(2), t.whtAmount.toFixed(2), t.payableToSupplier.toFixed(2)]));
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `form41-${org.selectedPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">
            {org.country === 'AE' ? '🏛️ الضرائب الإماراتية (UAE FTA VAT 5% & VAT 201)' : '🏛️ الضرائب المصرية (VAT 14% ونموذج 41 و ETA)'}
          </h1>
          <p className="text-slate-500 mt-1">
            {org.country === 'AE'
              ? 'إقرار ضريبة القيمة المضافة 5% (VAT 201) والتحقق من الرقم الضريبي الإماراتي (TRN 15 رقماً).'
              : 'ضريبة القيمة المضافة 14%، نموذج 41 للخصم والتحصيل، والتحقق المحلي لبنية ETA.'}
          </p>
        </div>
        <button onClick={exportForm41Csv} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">📥 تصدير نموذج 41 (CSV)</button>
      </div>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      {org.country === 'AE' && (
        <div className="bg-white dark:bg-navy-900 border border-emerald-500/30 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div><div className="text-slate-400">نسبة ضريبة القيمة المضافة (UAE FTA)</div><div className="text-lg font-extrabold font-mono text-emerald-500">5.00%</div></div>
          <div><div className="text-slate-400">نموذج الإقرار</div><div className="text-lg font-extrabold font-mono text-sky-500">VAT 201 (دبي / أبوظبي)</div></div>
          <div><div className="text-slate-400">تنسيق الرقم الضريبي</div><div className="text-sm font-bold font-mono">TRN (15 رقماً)</div></div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleVatSubmit} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🧮 حاسبة ومولّد قيود VAT 14%</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select name="txType" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
              <option value="sales">مبيعات (مخرجات 2105)</option>
              <option value="purchases">مشتريات (مدخلات 1108)</option>
            </select>
            <select name="priceMode" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
              <option value="excl">غير شامل الضريبة</option>
              <option value="incl">شامل الضريبة 14%</option>
            </select>
          </div>
          <input name="amount" type="number" step="0.01" required placeholder="المبلغ" className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-bold">توليد وترحيل قيد VAT</button>
        </form>

        <form onSubmit={handleWhtSubmit} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">📝 تسجيل نموذج 41 (الخصم والتحصيل)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input name="supplierName" required placeholder="اسم المورد" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
            <input name="supplierTaxId" required pattern="\d{9}" maxLength={9} placeholder="الرقم الضريبي (9 أرقام)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select name="rate" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
              <option value="1">1% توريدات/مقاولات</option>
              <option value="3">3% خدمات</option>
              <option value="5">5% أتعاب مهنية</option>
            </select>
            <input name="netAmount" type="number" step="0.01" required placeholder="القيمة الصافية" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-600 text-white font-bold">حفظ في سجل نموذج 41</button>
        </form>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">المورد</th><th className="p-3">الرقم الضريبي</th><th className="p-3">النسبة</th><th className="p-3">الصافي</th><th className="p-3">المستقطع (2106)</th><th className="p-3">المستحق للمورد</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {whtTxs.map((t) => (
              <tr key={t.id}><td className="p-3 font-sans font-bold">{t.supplierName}</td><td className="p-3">{t.supplierTaxId}</td><td className="p-3">{t.rate}%</td><td className="p-3">{fmt(t.netAmount)}</td><td className="p-3 text-amber-500 font-bold">{fmt(t.whtAmount)}</td><td className="p-3 text-emerald-500 font-bold">{fmt(t.payableToSupplier)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { fmt, fromScaledBigInt, round2 } from '@/lib/decimal';
import { computeVat14 } from '@/modules/egyptian-tax';

export default function ToolsPage() {
  const [vatAmt, setVatAmt] = useState('10000');
  const [vatMode, setVatMode] = useState<'excl' | 'incl'>('excl');
  const vatRes = computeVat14(vatAmt || '0', vatMode);

  const [loanPrincipal, setLoanPrincipal] = useState('120000');
  const [loanMonths, setLoanMonths] = useState('12');
  const [loanRatePct, setLoanRatePct] = useState('12');
  const p = round2(loanPrincipal || '0');
  const m = Math.max(1, parseInt(loanMonths || '12', 10));
  const rPct = parseFloat(loanRatePct || '0') / 100;
  const totalInterest = round2((p * BigInt(Math.round(rPct * 10000))) / 10000n);
  const monthlyInstallment = round2((p + totalInterest) / BigInt(m));

  const [fixedCost, setFixedCost] = useState('50000');
  const [unitPrice, setUnitPrice] = useState('500');
  const [unitVarCost, setUnitVarCost] = useState('300');
  const margin = parseFloat(unitPrice || '0') - parseFloat(unitVarCost || '0');
  const breakEvenUnits = margin > 0 ? Math.ceil(parseFloat(fixedCost || '0') / margin) : 0;

  const [eosYears, setEosYears] = useState('5');
  const [eosSalary, setEosSalary] = useState('10000');
  const [eosCountry, setEosCountry] = useState<'EG' | 'AE'>('EG');
  const yrs = parseFloat(eosYears || '0');
  const sal = round2(eosSalary || '0');
  const eosAmount = eosCountry === 'EG'
    ? round2((sal * BigInt(Math.round(yrs * 50))) / 100n)
    : round2((sal * BigInt(Math.round(yrs * 70))) / 100n);

  function exportLoanCsv() {
    const rows = [['الشهر', 'القسط الشهري', 'أصل القرض', 'الفائدة']];
    const monthlyP = fromScaledBigInt(round2(p / BigInt(m)), 2);
    const monthlyI = fromScaledBigInt(round2(totalInterest / BigInt(m)), 2);
    const inst = fromScaledBigInt(monthlyInstallment, 2);
    for (let i = 1; i <= m; i++) rows.push([String(i), inst, monthlyP, monthlyI]);
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'loan-amortization.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🧮 مركز الحاسبات والأدوات المحاسبية السريعة</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">1. حاسبة VAT 14% الفورية</div>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" value={vatAmt} onChange={(e) => setVatAmt(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <select value={vatMode} onChange={(e) => setVatMode(e.target.value as 'excl' | 'incl')} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
              <option value="excl">غير شامل الضريبة</option><option value="incl">شامل الضريبة 14%</option>
            </select>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono">
            الصافي: {fmt(vatRes.net)} | الضريبة: <span className="text-amber-500 font-bold">{fmt(vatRes.vat)}</span> | الإجمالي: <span className="text-emerald-500 font-bold">{fmt(vatRes.total)}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-sm">2. حاسبة القروض والأقساط</span>
            <button onClick={exportLoanCsv} className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold">📥 تصدير CSV</button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input type="number" value={loanPrincipal} onChange={(e) => setLoanPrincipal(e.target.value)} placeholder="المبلغ" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <input type="number" value={loanMonths} onChange={(e) => setLoanMonths(e.target.value)} placeholder="الشهور" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <input type="number" value={loanRatePct} onChange={(e) => setLoanRatePct(e.target.value)} placeholder="الفائدة %" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono">
            القسط الشهري: <span className="text-sky-500 font-bold">{fmt(monthlyInstallment)}</span> | إجمالي الفوائد: {fmt(totalInterest)}
          </div>
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">3. حاسبة نقطة التعادل (Break-Even)</div>
          <div className="grid grid-cols-3 gap-2">
            <input type="number" value={fixedCost} onChange={(e) => setFixedCost(e.target.value)} placeholder="تكاليف ثابتة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <input type="number" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="سعر البيع" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <input type="number" value={unitVarCost} onChange={(e) => setUnitVarCost(e.target.value)} placeholder="التكلفة المتغيرة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono">
            نقطة التعادل: <span className="text-emerald-500 font-bold">{breakEvenUnits} وحدة</span>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">4. حاسبة مكافأة نهاية الخدمة</div>
          <div className="grid grid-cols-3 gap-2">
            <select value={eosCountry} onChange={(e) => setEosCountry(e.target.value as 'EG' | 'AE')} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
              <option value="EG">مصر</option><option value="AE">الإمارات</option>
            </select>
            <input type="number" value={eosYears} onChange={(e) => setEosYears(e.target.value)} placeholder="السنوات" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <input type="number" value={eosSalary} onChange={(e) => setEosSalary(e.target.value)} placeholder="الراتب" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono">
            المكافأة التقديرية: <span className="text-amber-500 font-bold">{fmt(eosAmount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

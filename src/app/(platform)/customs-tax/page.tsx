'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { decimalAdd, decimalMul, fmt, fromScaledBigInt, round2, toScaledBigInt } from '@/lib/decimal';

export default function CustomsTaxPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const [fob, setFob] = useState('100000');
  const [freight, setFreight] = useState('10000');
  const [insurance, setInsurance] = useState('2000');
  const [dutyPct, setDutyPct] = useState('10');
  const [taxableSales, setTaxableSales] = useState('800000');
  const [exemptSales, setExemptSales] = useState('200000');
  const [msg, setMsg] = useState('');

  const cif = decimalAdd(decimalAdd(toScaledBigInt(fob || '0'), toScaledBigInt(freight || '0')), toScaledBigInt(insurance || '0'));
  const customsDuty = round2(decimalMul(cif, toScaledBigInt(dutyPct || '0') / 100n));
  const vatRate = org.country === 'AE' ? 5n : 14n;
  const importVat = round2(decimalMul(decimalAdd(cif, customsDuty), (vatRate * 10000n) / 100n));
  const wht1Pct = org.country === 'EG' ? round2(decimalMul(cif, 100n)) : 0n;
  const totalLanded = decimalAdd(decimalAdd(cif, customsDuty), decimalAdd(importVat, wht1Pct));

  const tSales = toScaledBigInt(taxableSales || '0');
  const eSales = toScaledBigInt(exemptSales || '0');
  const totalSales = decimalAdd(tSales, eSales);
  const proRataPct = totalSales > 0n ? Number((tSales * 100n) / totalSales) : 100;

  function postImportEntry() {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const landedNum = Number(fromScaledBigInt(totalLanded, 2));
    const jeId = 'JE-IMP-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `قيد استيراد وتكلفة واصلة (CIF Landed Cost)`,
          reference: jeId,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [{ accountCode: '1120', debit: landedNum, credit: 0 }, { accountCode: '1101', debit: 0, credit: landedNum }],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم ترحيل قيد الاستيراد (${jeId}) بقيمة ${fmt(totalLanded)} ${org.baseCurrency}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🚢 منظومة الضرائب والجمارك المتقدمة (CIF & Pro-Rata)</h1>
      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 font-bold">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">📦 حاسبة الجمارك والتكلفة الكاملة (CIF Landed Cost)</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
            <div><label className="block text-slate-400 font-sans mb-1">FOB</label><input type="number" value={fob} onChange={(e) => setFob(e.target.value)} className="w-full px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" /></div>
            <div><label className="block text-slate-400 font-sans mb-1">النولون</label><input type="number" value={freight} onChange={(e) => setFreight(e.target.value)} className="w-full px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" /></div>
            <div><label className="block text-slate-400 font-sans mb-1">التأمين</label><input type="number" value={insurance} onChange={(e) => setInsurance(e.target.value)} className="w-full px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" /></div>
            <div><label className="block text-slate-400 font-sans mb-1">جمارك %</label><input type="number" value={dutyPct} onChange={(e) => setDutyPct(e.target.value)} className="w-full px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" /></div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 font-mono space-y-1">
            <div>وعاء CIF: {fmt(cif)} | الجمارك: {fmt(customsDuty)} | VAT الواردات: {fmt(importVat)}</div>
            <div className="font-bold text-blue-600">إجمالي التكلفة الواصلة: {fmt(totalLanded)} {org.baseCurrency}</div>
          </div>
          <button onClick={postImportEntry} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold">ترحيل قيد الاستيراد للمخزون</button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">⚖️ نسبة الاسترداد النسبي (Pro-Rata VAT) وضريبة الدمغة</div>
          <div className="grid grid-cols-2 gap-2 font-mono">
            <div><label className="block text-slate-400 font-sans mb-1">مبيعات خاضعة</label><input type="number" value={taxableSales} onChange={(e) => setTaxableSales(e.target.value)} className="w-full px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" /></div>
            <div><label className="block text-slate-400 font-sans mb-1">مبيعات معفاة</label><input type="number" value={exemptSales} onChange={(e) => setExemptSales(e.target.value)} className="w-full px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" /></div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 font-mono">
            نسبة الاسترداد القابلة للخصم: <span className="text-blue-600 font-bold">{proRataPct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

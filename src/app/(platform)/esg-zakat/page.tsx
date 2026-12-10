'use client';

import { useState } from 'react';
import { computeTrialBalance, useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt, round2, decimalSub, decimalAdd } from '@/lib/decimal';

export default function EsgZakatPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const tb = computeTrialBalance(state);
  const [rateType, setRateType] = useState<'hijri' | 'gregorian'>('hijri');
  const [msg, setMsg] = useState('');

  const equityTotal = tb.rows.filter((r) => r.account.type === 'Equity').reduce((s, r) => decimalAdd(s, r.closingBalance), 0n);
  const fixedAssets = tb.rows.filter((r) => r.account.code === '1201').reduce((s, r) => decimalAdd(s, r.closingBalance), 0n);
  const zakatBase = decimalSub(equityTotal, fixedAssets);
  const zakatDue = zakatBase > 0n
    ? round2((zakatBase * (rateType === 'hijri' ? 250n : 25775n)) / (rateType === 'hijri' ? 10000n : 1000000n))
    : 0n;

  function postZakatEntry() {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const amt = Number(fromScaledBigInt(zakatDue, 2));
    if (amt <= 0) return;
    const jeId = 'JE-ZKT-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-31',
          period: org.selectedPeriod,
          description: 'استحقاق الزكاة الشرعية للشركات (2.5%)',
          reference: jeId,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [{ accountCode: '5201', debit: amt, credit: 0 }, { accountCode: '2101', debit: 0, credit: amt }],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم ترحيل قيد استحقاق الزكاة (${jeId}) بقيمة ${fmt(zakatDue)}`);
  }

  function exportEsgCsv() {
    const rows = [
      ['المؤشر', 'القيمة'],
      ['الوعاء الزكوي', fromScaledBigInt(zakatBase, 2)],
      ['الزكاة المستحقة', fromScaledBigInt(zakatDue, 2)],
      ['الانبعاثات الكربونية التقديرية (طن CO2)', '12.40'],
      ['مؤشر الحوكمة والامتثال', '94%'],
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `esg-zakat-${org.selectedPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">🌿 الزكاة الشرعية وتقارير الاستدامة (ESG)</h1>
        <button onClick={exportEsgCsv} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">📥 تصدير تقرير ESG (CSV)</button>
      </div>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🕌 حاسبة الزكاة الشرعية للشركات</div>
          <select value={rateType} onChange={(e) => setRateType(e.target.value as 'hijri' | 'gregorian')} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
            <option value="hijri">السنة الهجرية (2.5%)</option>
            <option value="gregorian">السنة الميلادية (2.5775%)</option>
          </select>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono space-y-1">
            <div>الوعاء الزكوي: <span className="font-bold">{fmt(zakatBase)} {org.baseCurrency}</span></div>
            <div>الزكاة المستحقة: <span className="font-bold text-emerald-500">{fmt(zakatDue)} {org.baseCurrency}</span></div>
          </div>
          <button onClick={postZakatEntry} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">ترحيل قيد استحقاق الزكاة</button>
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🌍 مؤشرات الاستدامة والحوكمة (ESG)</div>
          <div className="grid grid-cols-2 gap-3 font-mono">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950"><div className="text-slate-400 font-sans">الانبعاثات الكربونية</div><div className="text-lg font-bold text-amber-500">12.4 tCO2e</div></div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950"><div className="text-slate-400 font-sans">مؤشر الحوكمة</div><div className="text-lg font-bold text-emerald-500">94%</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

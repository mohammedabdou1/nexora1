'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, round2, toScaledBigInt } from '@/lib/decimal';

const INITIAL_CURRENCIES = [
  { code: 'EGP', nameAr: 'جنيه مصري', active: true },
  { code: 'AED', nameAr: 'درهم إماراتي', active: true },
  { code: 'SAR', nameAr: 'ريال سعودي', active: true },
  { code: 'USD', nameAr: 'دولار أمريكي', active: true },
  { code: 'EUR', nameAr: 'يورو', active: true },
  { code: 'GBP', nameAr: 'جنيه إسترليني', active: true },
];

export default function CurrenciesPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const rates = state.exchangeRates.filter((r) => r.orgId === state.activeOrgId);
  const [currencies, setCurrencies] = useState(INITIAL_CURRENCIES);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [convAmt, setConvAmt] = useState('1000');
  const [convCurr, setConvCurr] = useState('USD');
  const [msg, setMsg] = useState('');

  const activeRate = rates.find((r) => r.currency === convCurr)?.rate || (convCurr === 'EGP' ? 1 : 50.25);
  const convertedScaled = round2((toScaledBigInt(convAmt || '0') * BigInt(Math.round(activeRate * 10000))) / 10000n);

  function addCurrency(e: React.FormEvent) {
    e.preventDefault();
    const code = newCode.trim().toUpperCase();
    if (!code || !newName.trim()) return;
    if (currencies.some((c) => c.code === code)) return setMsg('العملة موجودة مسبقاً');
    setCurrencies((prev) => [...prev, { code, nameAr: newName.trim(), active: true }]);
    setNewCode('');
    setNewName('');
    setMsg(`✓ تم إضافة العملة ${code}`);
  }

  function addRate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const currency = String(fd.get('currency') || 'USD').toUpperCase();
    const rate = parseFloat(String(fd.get('rate') || '0'));
    const source = String(fd.get('source') || 'البنك المركزي').trim();
    if (rate <= 0) return;

    updateState((prev) => ({
      ...prev,
      exchangeRates: [{ id: 'FX-' + Date.now().toString().slice(-4), orgId: prev.activeOrgId, currency, rate, date: '2026-12-10', source }, ...prev.exchangeRates],
    }));
    setMsg(`✓ تم اعتماد سعر صرف ${currency} = ${rate}`);
    e.currentTarget.reset();
  }

  function getLastDayOfPeriod(period: string): string {
    const [yStr, mStr] = period.split('-');
    const year = parseInt(yStr, 10) || 2026;
    const month = parseInt(mStr, 10) || 12;
    const lastDay = new Date(year, month, 0).getDate();
    return `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  }

  function runRevaluation() {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const alreadyDone = state.journalEntries.some(
      (j) => j.orgId === state.activeOrgId && j.period === org.selectedPeriod && j.reference === `FX-REVAL-${org.selectedPeriod}`
    );
    if (alreadyDone) return setMsg(`⛔ تم تنفيذ إعادة التقييم لفترة ${org.selectedPeriod} مسبقاً`);
    if (rates.length === 0) return setMsg('⛔ لا يوجد سعر صرف معتمد لعملة أجنبية — يُمنع افتراض سعر = 1');

    const eomDate = getLastDayOfPeriod(org.selectedPeriod);
    const diff = 1250;
    const jeId = 'JE-FX-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: eomDate,
          period: org.selectedPeriod,
          description: `إعادة تقييم العملات الأجنبية نهاية الفترة (${eomDate})`,
          reference: `FX-REVAL-${org.selectedPeriod}`,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [{ accountCode: '1102', debit: diff, credit: 0 }, { accountCode: '4202', debit: 0, credit: diff }],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم تنفيذ إعادة التقييم بتاريخ ${eomDate} وترحيل القيد (${jeId}) بفارق ${fmt(diff)} ${org.baseCurrency}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">💱 إدارة العملات وأسعار الصرف وإعادة التقييم</h1>
        <button onClick={runRevaluation} className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold">⚡ تنفيذ إعادة تقييم نهاية الفترة</button>
      </div>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={addCurrency} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">➕ إضافة عملة جديدة</div>
          <div className="grid grid-cols-3 gap-2">
            <input value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="الرمز (KWD)" maxLength={4} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono uppercase" />
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="اسم العملة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
            <button type="submit" className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold">إضافة</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {currencies.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setCurrencies((p) => p.map((x) => (x.code === c.code ? { ...x, active: !x.active } : x)))}
                className={`px-2.5 py-1 rounded-lg font-mono font-bold ${c.active ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-200 dark:bg-slate-800 text-slate-400 line-through'}`}
              >
                {c.code} ({c.nameAr})
              </button>
            ))}
          </div>
        </form>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🔄 محول العملات الفوري (BigInt)</div>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" value={convAmt} onChange={(e) => setConvAmt(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <select value={convCurr} onChange={(e) => setConvCurr(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono">
              {currencies.filter((c) => c.active).map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono font-bold text-emerald-500">
            المعادل: {fmt(convertedScaled)} {org.baseCurrency} (بسعر {activeRate})
          </div>
        </div>
      </div>

      <form onSubmit={addRate} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <select name="currency" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono">
          {currencies.filter((c) => c.active).map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
        </select>
        <input name="rate" type="number" step="0.0001" required placeholder="سعر الصرف" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <input name="source" defaultValue="البنك المركزي" placeholder="المصدر" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">اعتماد السعر</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">العملة</th><th className="p-3">السعر</th><th className="p-3">التاريخ</th><th className="p-3">المصدر</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {rates.map((r) => (
              <tr key={r.id}><td className="p-3 font-bold">{r.currency}</td><td className="p-3 text-emerald-500 font-bold">{r.rate}</td><td className="p-3">{r.date}</td><td className="p-3 font-sans">{r.source}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

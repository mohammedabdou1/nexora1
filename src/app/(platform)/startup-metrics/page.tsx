'use client';

import { useState } from 'react';
import { computeTrialBalance, useNexoraState } from '@/lib/sandbox-store';
import { fmt, decimalSub, toScaledBigInt } from '@/lib/decimal';

export default function StartupMetricsPage() {
  const { state } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const tb = computeTrialBalance(state);
  const [basis, setBasis] = useState<'accrual' | 'cash'>('accrual');

  const accrualRev = toScaledBigInt(tb.rows.filter((r) => r.account.type === 'Revenue').reduce((s, r) => s + r.closingBalance, 0));
  const cashCollected = toScaledBigInt(state.invoices.filter((i) => i.orgId === state.activeOrgId).reduce((s, i) => s + i.paidAmount, 0));
  const totalExp = toScaledBigInt(tb.rows.filter((r) => r.account.type === 'Expense').reduce((s, r) => s + r.closingBalance, 0));
  const cashBalance = toScaledBigInt(tb.rows.find((r) => r.account.code === '1101')?.closingBalance || 650000);

  const displayedRev = basis === 'accrual' ? accrualRev : cashCollected;
  const netProfit = decimalSub(displayedRev, totalExp);
  const mrr = accrualRev / 12n;
  const arr = mrr * 12n;

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">🚀 المحاسبة ثنائية الأساس ومؤشرات الشركات الناشئة</h1>
        <div className="flex gap-2">
          <button onClick={() => setBasis('accrual')} className={`px-4 py-2 rounded-xl font-bold ${basis === 'accrual' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800'}`}>أساس الاستحقاق (Accrual)</button>
          <button onClick={() => setBasis('cash')} className={`px-4 py-2 rounded-xl font-bold ${basis === 'cash' ? 'bg-sky-600 text-white' : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800'}`}>الأساس النقدي (Cash)</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400 font-sans">الإيراد ({basis === 'accrual' ? 'استحقاق' : 'نقدي'})</div>
          <div className="text-lg font-extrabold text-emerald-500 mt-1">{fmt(displayedRev)} {org.baseCurrency}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400 font-sans">صافي النتيجة</div>
          <div className="text-lg font-extrabold text-sky-500 mt-1">{fmt(netProfit)} {org.baseCurrency}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400 font-sans">MRR / ARR</div>
          <div className="text-sm font-extrabold text-amber-500 mt-1">{fmt(mrr)} / {fmt(arr)}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400 font-sans">المدرج النقدي (Cash Balance)</div>
          <div className="text-lg font-extrabold text-emerald-500 mt-1">{fmt(cashBalance)} {org.baseCurrency}</div>
        </div>
      </div>
    </div>
  );
}

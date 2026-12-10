'use client';

import Link from 'next/link';
import { computeTrialBalance, useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function DashboardPage() {
  const { state } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const tb = computeTrialBalance(state);

  const draftsCount = state.journalEntries.filter((j) => j.orgId === state.activeOrgId && j.status === 'Draft').length;
  const openInvoices = state.invoices.filter((i) => i.orgId === state.activeOrgId && i.status !== 'Paid').length;
  const pendingBank = state.bankLines.filter((b) => b.orgId === state.activeOrgId && b.status !== 'Matched').length;

  const totalRev = tb.rows.filter((r) => r.account.type === 'Revenue').reduce((s, r) => s + r.closingBalance, 0);
  const totalExp = tb.rows.filter((r) => r.account.type === 'Expense').reduce((s, r) => s + r.closingBalance, 0);
  const maxBar = Math.max(totalRev, totalExp, 1);

  return (
    <div className="space-y-6 text-xs">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          📊 لوحة القيادة المالية — {org.name}
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          التوطين: {org.country === 'AE' ? 'الإمارات (UAE FTA 5%)' : 'مصر (ETA VAT 14%)'} · العملة: {org.baseCurrency}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/accounting" className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 hover:border-emerald-500 transition">
          <div className="text-slate-400">مسودات القيود المعلّقة</div>
          <div className="text-xl font-extrabold font-mono text-amber-500 mt-1">{draftsCount}</div>
        </Link>
        <Link href="/invoices" className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 hover:border-emerald-500 transition">
          <div className="text-slate-400">فواتير بانتظار التحصيل</div>
          <div className="text-xl font-extrabold font-mono text-sky-500 mt-1">{openInvoices}</div>
        </Link>
        <Link href="/banking" className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 hover:border-emerald-500 transition">
          <div className="text-slate-400">حركات بنكية غير مطابقة</div>
          <div className="text-xl font-extrabold font-mono text-rose-500 mt-1">{pendingBank}</div>
        </Link>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="font-extrabold text-sm">📈 مقارنة الإيرادات بالمصروفات ({org.selectedPeriod})</div>
        <div className="space-y-3">
          <div>
            <div className="flex justify-between mb-1"><span>الإيرادات</span><span className="font-mono font-bold text-emerald-500">{fmt(totalRev)} {org.baseCurrency}</span></div>
            <div className="h-3 rounded-full bg-slate-100 dark:bg-navy-950 overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.round((totalRev / maxBar) * 100)}%` }} /></div>
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>المصروفات</span><span className="font-mono font-bold text-rose-500">{fmt(totalExp)} {org.baseCurrency}</span></div>
            <div className="h-3 rounded-full bg-slate-100 dark:bg-navy-950 overflow-hidden"><div className="h-full bg-rose-500 rounded-full" style={{ width: `${Math.round((totalExp / maxBar) * 100)}%` }} /></div>
          </div>
        </div>
      </div>
    </div>
  );
}

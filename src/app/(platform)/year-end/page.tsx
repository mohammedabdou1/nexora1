'use client';

import { useState } from 'react';
import { computeTrialBalance, useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt, decimalSub } from '@/lib/decimal';

export default function YearEndPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const tb = computeTrialBalance(state);
  const [msg, setMsg] = useState('');

  const draftsCount = state.journalEntries.filter((j) => j.orgId === state.activeOrgId && j.status === 'Draft').length;
  const assetsDepDone = state.fixedAssets.filter((a) => a.orgId === state.activeOrgId).every((a) => a.lastDepPeriod === org.selectedPeriod);
  const totalRev = tb.rows.filter((r) => r.account.type === 'Revenue').reduce((s, r) => s + r.closingBalance, 0);
  const totalExp = tb.rows.filter((r) => r.account.type === 'Expense').reduce((s, r) => s + r.closingBalance, 0);
  const netProfit = Number(fromScaledBigInt(decimalSub(totalRev, totalExp), 2));

  function runYearEndClosing() {
    if (org.periodClosed) return setMsg('⛔ السنة/الفترة مقفلة بالفعل');
    if (draftsCount > 0 || !tb.isBalanced) return setMsg('⛔ يرجى ترحيل جميع المسودات والتأكد من توازن ميزان المراجعة أولاً');

    const lines = tb.rows
      .filter((r) => (r.account.type === 'Revenue' || r.account.type === 'Expense') && r.closingBalance !== 0)
      .map((r) => ({
        accountCode: r.account.code,
        debit: r.account.type === 'Revenue' ? r.closingBalance : 0,
        credit: r.account.type === 'Expense' ? r.closingBalance : 0,
      }));
    lines.push({ accountCode: '3102', debit: netProfit < 0 ? Math.abs(netProfit) : 0, credit: netProfit >= 0 ? netProfit : 0 });

    const jeId = 'JE-CLOSE-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      orgs: prev.orgs.map((o) => (o.id === prev.activeOrgId ? { ...o, periodClosed: true } : o)),
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-31',
          period: org.selectedPeriod,
          description: `قيد الإقفال السنوي وترحيل صافي الربح إلى الأرباح المحتجزة (3102)`,
          reference: jeId,
          status: 'Posted',
          createdBy: 'Owner',
          approvedBy: 'Owner',
          lines,
        },
        ...prev.journalEntries,
      ],
      auditLogs: [{ id: 'AUD-' + Date.now(), orgId: prev.activeOrgId, at: '2026-12-31', action: 'إقفال السنة المالية', detail: `${jeId} — صافي الربح ${fmt(netProfit)}`, actor: 'Owner' }, ...prev.auditLogs],
    }));
    setMsg(`✓ تم إقفال السنة المالية وترحيل قيد الإقفال (${jeId}) بنجاح`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🔒 معالج إقفال السنة المالية والترحيل الختامي</h1>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">✅ قائمة التحقق قبل الإقفال (Pre-Closing Checklist)</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950">المسودات المعلّقة: <span className={`font-bold ${draftsCount === 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{draftsCount === 0 ? '✓ صفر' : `${draftsCount} مسودة`}</span></div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950">توازن ميزان المراجعة: <span className={`font-bold ${tb.isBalanced ? 'text-emerald-500' : 'text-rose-500'}`}>{tb.isBalanced ? '✓ متوازن' : '⛔ غير متوازن'}</span></div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950">إهلاك الأصول: <span className={`font-bold ${assetsDepDone ? 'text-emerald-500' : 'text-amber-500'}`}>{assetsDepDone ? '✓ مكتمل' : 'معلّق'}</span></div>
        </div>
        <div className="p-3 rounded-xl bg-emerald-500/10 font-mono font-bold">صافي الربح المرحّل لحساب (3102): {fmt(netProfit)} {org.baseCurrency}</div>
        <button onClick={runYearEndClosing} className="px-5 py-2.5 rounded-xl bg-rose-600 text-white font-bold">تنفيذ قيد الإقفال السنوي وقفل السنة</button>
      </div>
    </div>
  );
}

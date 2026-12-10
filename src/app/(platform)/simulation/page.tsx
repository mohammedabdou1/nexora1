'use client';

import { useState } from 'react';
import { computeTrialBalance, useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function SimulationPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const tb = computeTrialBalance(state);
  const [simAmount, setSimAmount] = useState('100000');
  const [simDesc, setSimDesc] = useState('محاكاة شراء أصل ثابت جديد');
  const [msg, setMsg] = useState('');

  const currentAssets = tb.rows.filter((r) => r.account.type === 'Asset').reduce((s, r) => s + r.closingBalance, 0);
  const simVal = parseFloat(simAmount || '0');
  const projectedAssets = currentAssets + simVal;

  function commitSimulation() {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    if (simVal <= 0) return;
    const jeId = 'JE-SIM-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: simDesc,
          reference: jeId,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [{ accountCode: '1201', debit: simVal, credit: 0 }, { accountCode: '1101', debit: 0, credit: simVal }],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم اعتماد المحاكاة ونقلها للدفاتر الحقيقية (${jeId})`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🧪 وضع المحاكاة الآمن (What-If Accounting Sandbox)</h1>
      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">معاينة الأثر المالي قبل الترحيل الفعلي</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input value={simDesc} onChange={(e) => setSimDesc(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" />
          <input type="number" value={simAmount} onChange={(e) => setSimAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">الأصول الحالية: {fmt(currentAssets)} {org.baseCurrency}</div>
          <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600 font-bold">الأصول المتوقعة بعد المحاكاة: {fmt(projectedAssets)} {org.baseCurrency}</div>
        </div>
        <div className="flex gap-2">
          <button onClick={commitSimulation} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold">اعتماد ونقل للدفاتر الحقيقية</button>
          <button onClick={() => setMsg('تم تجاهل التجربة دون تعديل الدفاتر')} className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">تجاهل التجربة</button>
        </div>
      </div>
    </div>
  );
}

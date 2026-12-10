'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt, round2, toScaledBigInt } from '@/lib/decimal';

export default function EquityInvestorsPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const [profitToDistribute, setProfitToDistribute] = useState('200000');
  const [msg, setMsg] = useState('');

  const shareholders = [
    { name: 'محمد عبده (المؤسس)', sharePct: 60 },
    { name: 'شركة دلتا للاستثمار', sharePct: 40 },
  ];

  function distributeProfits() {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const total = Number(fromScaledBigInt(round2(profitToDistribute || '0'), 2));
    if (total <= 0) return;
    const jeId = 'JE-DIV-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-31',
          period: org.selectedPeriod,
          description: 'توزيع أرباح الشركاء والمساهمين',
          reference: jeId,
          status: 'Posted',
          createdBy: 'Owner',
          approvedBy: 'Owner',
          lines: [{ accountCode: '3201', debit: total, credit: 0 }, { accountCode: '2101', debit: 0, credit: total }],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم ترحيل قيد توزيع الأرباح (${jeId}) بقيمة ${fmt(total)} ${org.baseCurrency}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">💼 مالية المالك، حصص الشركاء، وتوزيعات الأرباح</h1>
      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">📊 معالج توزيع الأرباح حسب نسب الملكية</div>
        <div className="flex flex-wrap gap-3 items-center">
          <input type="number" value={profitToDistribute} onChange={(e) => setProfitToDistribute(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono" />
          <button onClick={distributeProfits} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold">ترحيل قيد توزيع الأرباح</button>
        </div>
        <div className="space-y-2 pt-2">
          {shareholders.map((s) => {
            const shareAmt = round2((toScaledBigInt(profitToDistribute || '0') * BigInt(s.sharePct)) / 100n);
            return (
              <div key={s.name} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between font-mono">
                <span className="font-sans font-bold">{s.name} ({s.sharePct}%)</span>
                <span className="text-blue-600 font-bold">{fmt(shareAmt)} {org.baseCurrency}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

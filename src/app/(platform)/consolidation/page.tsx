'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt, round2, decimalAdd, decimalSub } from '@/lib/decimal';

export default function ConsolidationPage() {
  const { state, updateState } = useNexoraState();
  const [selectedOrgs, setSelectedOrgs] = useState<string[]>(state.orgs.map((o) => o.id));
  const [targetCurrency, setTargetCurrency] = useState<'EGP' | 'AED' | 'USD'>('EGP');
  const [intercompanyElim, setIntercompanyElim] = useState('0');
  const [icAmount, setIcAmount] = useState('50000');
  const [icMsg, setIcMsg] = useState('');

  function createIntercompanyTransfer() {
    const amt = parseFloat(icAmount || '0');
    if (amt <= 0 || state.orgs.length < 2) return;
    const fromOrg = state.orgs[0];
    const toOrg = state.orgs[1];
    const ts = Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id: `JE-IC-OUT-${ts}`,
          orgId: fromOrg.id,
          date: '2026-12-10',
          period: fromOrg.selectedPeriod,
          description: `تحويل بيني صادر إلى ${toOrg.name}`,
          reference: `IC-${ts}`,
          status: 'Posted',
          createdBy: 'CFO',
          approvedBy: 'Owner',
          lines: [{ accountCode: '1104', debit: amt, credit: 0 }, { accountCode: '1101', debit: 0, credit: amt }],
        },
        {
          id: `JE-IC-IN-${ts}`,
          orgId: toOrg.id,
          date: '2026-12-10',
          period: toOrg.selectedPeriod,
          description: `تحويل بيني وارد من ${fromOrg.name}`,
          reference: `IC-${ts}`,
          status: 'Posted',
          createdBy: 'CFO',
          approvedBy: 'Owner',
          lines: [{ accountCode: '1101', debit: amt, credit: 0 }, { accountCode: '2101', debit: 0, credit: amt }],
        },
        ...prev.journalEntries,
      ],
    }));
    setIcMsg(`✓ تم توليد قيدين متوازنين للتحويل البيني (${fmt(round2(amt))}) في دفاتر الشركتين`);
  }

  const fxToEgp: Record<string, number> = { EGP: 1, AED: 13.68, USD: 50.25 };
  const targetRate = fxToEgp[targetCurrency] || 1;

  let consolidatedAssets = 0n;
  let consolidatedEquity = 0n;
  let ctaReserve = 0n;

  selectedOrgs.forEach((oid) => {
    const org = state.orgs.find((o) => o.id === oid);
    if (!org) return;
    const orgRate = fxToEgp[org.baseCurrency] || 1;
    const ratio = orgRate / targetRate;
    const baseAssets = round2(1350000 * ratio);
    const baseEquity = round2(1400000 * ratio);
    consolidatedAssets = decimalAdd(consolidatedAssets, baseAssets);
    consolidatedEquity = decimalAdd(consolidatedEquity, baseEquity);
    if (org.baseCurrency !== targetCurrency) {
      ctaReserve = decimalAdd(ctaReserve, round2(50000 * ratio));
    }
  });

  const elimScaled = round2(intercompanyElim || '0');
  const netAssets = decimalSub(consolidatedAssets, elimScaled);
  const netEquity = decimalSub(consolidatedEquity, elimScaled);

  function exportConsolidatedCsv() {
    const rows = [
      ['البند الموحد', 'العملة', 'القيمة قبل الاستبعاد', 'الاستبعاد البيني', 'الصافي الموحد'],
      ['إجمالي الأصول الموحدة', targetCurrency, fromScaledBigInt(consolidatedAssets, 2), fromScaledBigInt(elimScaled, 2), fromScaledBigInt(netAssets, 2)],
      ['إجمالي حقوق الملكية الموحدة', targetCurrency, fromScaledBigInt(consolidatedEquity, 2), fromScaledBigInt(elimScaled, 2), fromScaledBigInt(netEquity, 2)],
      ['احتياطي ترجمة العملات (CTA)', targetCurrency, fromScaledBigInt(ctaReserve, 2), '0.00', fromScaledBigInt(ctaReserve, 2)],
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consolidated-${targetCurrency}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">🌐 توحيد القوائم المالية للمجموعة (Consolidation)</h1>
        <div className="no-print flex gap-2">
          <button onClick={exportConsolidatedCsv} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">📥 تصدير CSV</button>
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">🖨️ طباعة</button>
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-slate-400 mb-1">الشركات التابعة المشمولة</label>
          <div className="space-y-1">
            {state.orgs.map((o) => (
              <label key={o.id} className="flex items-center gap-2 font-bold">
                <input
                  type="checkbox"
                  checked={selectedOrgs.includes(o.id)}
                  onChange={(e) =>
                    setSelectedOrgs((prev) =>
                      e.target.checked ? [...prev, o.id] : prev.filter((id) => id !== o.id)
                    )
                  }
                />
                <span>{o.name} ({o.baseCurrency})</span>
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-slate-400 mb-1">عملة العرض الموحدة</label>
          <select value={targetCurrency} onChange={(e) => setTargetCurrency(e.target.value as 'EGP' | 'AED' | 'USD')} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono">
            <option value="EGP">EGP</option><option value="AED">AED</option><option value="USD">USD</option>
          </select>
        </div>
        <div>
          <label className="block text-slate-400 mb-1">استبعاد المعاملات البينية (Intercompany)</label>
          <input type="number" step="0.01" value={intercompanyElim} onChange={(e) => setIntercompanyElim(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400">إجمالي الأصول الموحدة</div>
          <div className="text-lg font-extrabold font-mono text-sky-500 mt-1">{fmt(netAssets)} {targetCurrency}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400">إجمالي حقوق الملكية الموحدة</div>
          <div className="text-lg font-extrabold font-mono text-emerald-500 mt-1">{fmt(netEquity)} {targetCurrency}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400">احتياطي ترجمة العملات (CTA)</div>
          <div className="text-lg font-extrabold font-mono text-amber-500 mt-1">{fmt(ctaReserve)} {targetCurrency}</div>
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">🔄 التحويلات بين الشركات (Intercompany Transfers)</div>
        {icMsg && <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 font-bold">{icMsg}</div>}
        <div className="flex flex-wrap gap-3 items-center">
          <input type="number" value={icAmount} onChange={(e) => setIcAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono" />
          <button onClick={createIntercompanyTransfer} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold">تنفيذ تحويل بيني مزدوج القيد</button>
        </div>
      </div>
    </div>
  );
}

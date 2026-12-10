'use client';

import { computeTrialBalance, useNexoraState } from '@/lib/sandbox-store';
import { fmt, decimalAdd, decimalSub, toScaledBigInt } from '@/lib/decimal';

export default function TreasuryPage() {
  const { state } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const tb = computeTrialBalance(state);
  const facilities = (state.treasuryFacilities || []).filter((f) => f.orgId === state.activeOrgId);

  const cashRow = tb.rows.find((r) => r.account.code === '1101');
  const startingCash = toScaledBigInt(cashRow ? cashRow.closingBalance : 650000);
  const openInflows = state.invoices
    .filter((i) => i.orgId === state.activeOrgId && i.status !== 'Paid')
    .reduce((s, i) => decimalAdd(s, i.totalAmount - i.paidAmount), 0n);

  const weeks = Array.from({ length: 13 }, (_, idx) => {
    const inflow = idx === 1 ? openInflows : 0n;
    const outflow = idx % 4 === 3 ? toScaledBigInt(45000) : toScaledBigInt(5000);
    const net = decimalSub(decimalAdd(startingCash, inflow), outflow * BigInt(idx + 1));
    return { week: idx + 1, inflow, outflow, net };
  });

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">💰 إدارة الخزينة والتنبؤ بالتدفقات النقدية (13 أسبوعاً)</h1>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">📈 توقعات التدفق النقدي لـ 13 أسبوعاً ({org.baseCurrency})</div>
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الأسبوع</th><th className="p-3">التدفقات الداخلة</th><th className="p-3">التدفقات الخارجة</th><th className="p-3">المركز النقدي المتوقع</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {weeks.map((w) => (
              <tr key={w.week}>
                <td className="p-3 font-sans font-bold">الأسبوع {w.week}</td>
                <td className="p-3 text-emerald-500">{fmt(w.inflow)}</td>
                <td className="p-3 text-rose-500">{fmt(w.outflow)}</td>
                <td className={`p-3 font-bold ${w.net < 0n ? 'text-rose-500' : 'text-sky-500'}`}>{fmt(w.net)} {w.net < 0n ? '⚠️ عجز' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">🏦 التسهيلات البنكية والقروض وخطابات الضمان (LG / LC)</div>
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">النوع</th><th className="p-3">البنك</th><th className="p-3">الحد الممنوح</th><th className="p-3">المستخدم</th><th className="p-3">تاريخ الانتهاء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {facilities.map((f) => (
              <tr key={f.id}>
                <td className="p-3 font-sans font-bold">{f.type}</td>
                <td className="p-3 font-sans">{f.bankName}</td>
                <td className="p-3">{fmt(f.limitAmount)}</td>
                <td className="p-3 text-amber-500">{fmt(f.usedAmount)}</td>
                <td className="p-3">{f.expiryDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

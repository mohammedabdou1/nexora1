'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt } from '@/lib/decimal';
import { computeEmployeeNetPay } from '@/modules/payroll';

export default function PayrollPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const emps = state.employees.filter((e) => e.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  function runPayroll() {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const pending = emps.filter((e) => e.lastPayrollPeriod !== org.selectedPeriod);
    if (pending.length === 0) return setMsg('تم ترحيل مسير رواتب هذه الفترة مسبقاً');

    let totalGross = 0;
    let totalTax = 0;
    let totalIns = 0;
    let totalNet = 0;

    pending.forEach((e) => {
      const calc = computeEmployeeNetPay(e.basicSalary, e.allowances);
      totalGross += Number(fromScaledBigInt(calc.gross, 2));
      totalTax += Number(fromScaledBigInt(calc.incomeTax, 2));
      totalIns += Number(fromScaledBigInt(calc.socialInsurance, 2));
      totalNet += Number(fromScaledBigInt(calc.netPay, 2));
    });

    const jeId = 'JE-PAY-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.orgId === prev.activeOrgId ? { ...e, lastPayrollPeriod: org.selectedPeriod } : e)),
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `مسير الرواتب والتأمينات وكسب العمل (${org.selectedPeriod})`,
          reference: jeId,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: '5202', debit: totalGross, credit: 0 },
            { accountCode: '2107', debit: 0, credit: totalTax },
            { accountCode: '2108', debit: 0, credit: totalIns },
            { accountCode: '2109', debit: 0, credit: totalNet },
          ],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم ترحيل مسير الرواتب (${jeId}) — الصافي: ${fmt(totalNet)}`);
  }

  function exportPayrollCsv() {
    const rows = [['الموظف', 'المسمى', 'الإجمالي', 'التأمينات (11%)', 'كسب العمل', 'الصافي']];
    emps.forEach((e) => {
      const calc = computeEmployeeNetPay(e.basicSalary, e.allowances);
      rows.push([
        e.nameAr,
        e.title,
        fromScaledBigInt(calc.gross, 2),
        fromScaledBigInt(calc.socialInsurance, 2),
        fromScaledBigInt(calc.incomeTax, 2),
        fromScaledBigInt(calc.netPay, 2),
      ]);
    });
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payroll-${org.selectedPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">👥 الرواتب وكسب العمل والتأمينات</h1>
          <p className="text-amber-500 font-bold mt-1">ℹ️ تنويه: حساب ضريبة كسب العمل والتأمينات استرشادي يخضع لمراجعة المختص.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportPayrollCsv} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">📥 تصدير CSV</button>
          <button onClick={runPayroll} className="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold">⚡ ترحيل مسير الرواتب ({org.selectedPeriod})</button>
        </div>
      </div>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الموظف</th><th className="p-3">المسمى</th><th className="p-3">الراتب + البدلات</th><th className="p-3">التأمينات (11%)</th><th className="p-3">كسب العمل</th><th className="p-3">الصافي</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {emps.map((e) => {
              const calc = computeEmployeeNetPay(e.basicSalary, e.allowances);
              return (
                <tr key={e.id}>
                  <td className="p-3 font-sans font-bold">{e.nameAr}</td>
                  <td className="p-3 font-sans">{e.title}</td>
                  <td className="p-3">{fmt(calc.gross)}</td>
                  <td className="p-3 text-rose-500">{fmt(calc.socialInsurance)}</td>
                  <td className="p-3 text-amber-500">{fmt(calc.incomeTax)}</td>
                  <td className="p-3 text-emerald-500 font-bold">{fmt(calc.netPay)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

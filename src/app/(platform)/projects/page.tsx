'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt, round2 } from '@/lib/decimal';
import { computeVat14 } from '@/modules/egyptian-tax';

export default function ProjectsPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const projects = (state.projects || []).filter((p) => p.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  function issueProgressBilling(prjId: string) {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const prj = projects.find((p) => p.id === prjId);
    if (!prj) return;

    const grossBill = round2(prj.contractValue * 0.25); // 25% progress billing
    const retention = Number(fromScaledBigInt(round2((grossBill * BigInt(prj.retentionPct)) / 100n), 2));
    const { net, vat } = computeVat14(grossBill, 'excl');
    const n = Number(fromScaledBigInt(net, 2));
    const v = Number(fromScaledBigInt(vat, 2));
    const receivable = n + v - retention;
    const jeId = 'JE-PRJ-' + Date.now().toString().slice(-4);

    updateState((prev) => ({
      ...prev,
      projects: (prev.projects || []).map((p) => (p.id === prjId ? { ...p, billedAmount: p.billedAmount + n } : p)),
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `مستخلص أعمال (${prj.name}) — ضمان ${prj.retentionPct}%`,
          reference: prj.id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: '1104', debit: receivable, credit: 0 },
            { accountCode: '1105', debit: retention, credit: 0 },
            { accountCode: '4101', debit: 0, credit: n },
            { accountCode: '2105', debit: 0, credit: v },
          ],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم إصدار مستخلص الأعمال وترحيل القيد (${jeId}) — استقطاع ضمان: ${fmt(retention)}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🏗️ محاسبة المشاريع والمقاولات والمستخلصات</h1>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">المشروع</th><th className="p-3">العميل</th><th className="p-3">العقد</th><th className="p-3">التكلفة الفعلية</th><th className="p-3">الإنجاز %</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {projects.map((p) => {
              const progressPct = p.budget > 0 ? Math.min(100, Math.round((p.actualCost / p.budget) * 100)) : 0;
              return (
                <tr key={p.id}>
                  <td className="p-3 font-sans font-bold">{p.name}</td>
                  <td className="p-3 font-sans">{p.clientName}</td>
                  <td className="p-3">{fmt(p.contractValue)} {org.baseCurrency}</td>
                  <td className="p-3 text-amber-500">{fmt(p.actualCost)}</td>
                  <td className="p-3 text-emerald-500 font-bold">{progressPct}%</td>
                  <td className="p-3 font-sans"><button onClick={() => issueProgressBilling(p.id)} className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold">إصدار مستخلص (ضمان {p.retentionPct}%)</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

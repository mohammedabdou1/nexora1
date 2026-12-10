'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt } from '@/lib/decimal';
import { computeMonthlyDepreciation } from '@/modules/fixed-assets';

export default function AssetsPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const assets = state.fixedAssets.filter((a) => a.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  function addAsset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const nameAr = String(fd.get('nameAr') || '').trim();
    const category = String(fd.get('category') || 'أجهزة ومعدات');
    const cost = parseFloat(String(fd.get('cost') || '0'));
    const salvage = parseFloat(String(fd.get('salvage') || '0'));
    const lifeMonths = parseInt(String(fd.get('lifeMonths') || '36'), 10);
    if (!nameAr || cost <= 0 || lifeMonths <= 0) return;

    updateState((prev) => ({
      ...prev,
      fixedAssets: [...prev.fixedAssets, { id: 'AST-' + Date.now().toString().slice(-4), orgId: prev.activeOrgId, nameAr, category, cost, salvage, lifeMonths, accumulatedDep: 0, lastDepPeriod: '' }],
    }));
    setMsg(`✓ تم تسجيل الأصل الثابت ${nameAr}`);
    e.currentTarget.reset();
  }

  function runMonthlyDep() {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const eligible = assets.filter((a) => a.lastDepPeriod !== org.selectedPeriod);
    if (eligible.length === 0) return setMsg('تم تشغيل إهلاك هذه الفترة مسبقاً لجميع الأصول');

    let totalDep = 0;
    const updated = state.fixedAssets.map((a) => {
      if (a.orgId !== state.activeOrgId || a.lastDepPeriod === org.selectedPeriod) return a;
      const monthly = Number(fromScaledBigInt(computeMonthlyDepreciation(a.cost - a.salvage, a.lifeMonths), 2));
      totalDep += monthly;
      return { ...a, accumulatedDep: a.accumulatedDep + monthly, lastDepPeriod: org.selectedPeriod };
    });

    const jeId = 'JE-DEP-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      fixedAssets: updated,
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `إهلاك الأصول الثابتة لفترة ${org.selectedPeriod}`,
          reference: jeId,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: '5203', debit: totalDep, credit: 0 },
            { accountCode: '1202', debit: 0, credit: totalDep },
          ],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم تشغيل إهلاك الشهر وترحيل القيد (${jeId}) بقيمة ${fmt(totalDep)}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">🏢 الأصول الثابتة وجدول الإهلاك</h1>
        <button onClick={runMonthlyDep} className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold">⚡ تشغيل إهلاك الشهر ({org.selectedPeriod})</button>
      </div>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <form onSubmit={addAsset} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <input name="nameAr" required placeholder="اسم الأصل" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <input name="category" defaultValue="أجهزة ومعدات" placeholder="التصنيف" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <input name="cost" type="number" step="0.01" required placeholder="التكلفة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <input name="salvage" type="number" step="0.01" defaultValue={0} placeholder="القيمة المتبقية" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <input name="lifeMonths" type="number" defaultValue={36} placeholder="العمر (شهور)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <button type="submit" className="sm:col-span-5 py-2 rounded-xl bg-emerald-600 text-white font-bold">إضافة أصل ثابت</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الأصل</th><th className="p-3">التصنيف</th><th className="p-3">التكلفة</th><th className="p-3">مجمع الإهلاك</th><th className="p-3">صافي القيمة الدفترية</th><th className="p-3">العهدة والصيانة</th><th className="p-3">آخر إهلاك</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {assets.map((a) => (
              <tr key={a.id}>
                <td className="p-3 font-sans font-bold">{a.nameAr}</td>
                <td className="p-3 font-sans">{a.category}</td>
                <td className="p-3">{fmt(a.cost)}</td>
                <td className="p-3 text-rose-500">{fmt(a.accumulatedDep)}</td>
                <td className="p-3 text-emerald-500 font-bold">{fmt(a.cost - a.accumulatedDep)}</td>
                <td className="p-3 font-sans text-[11px]">عهدة: أحمد محمود · صيانة: 2027-01-15</td>
                <td className="p-3">{a.lastDepPeriod || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

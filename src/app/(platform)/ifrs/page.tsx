'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt, round2, decimalAdd } from '@/lib/decimal';

export default function IfrsPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const leases = (state.ifrsLeases || []).filter((l) => l.orgId === state.activeOrgId);
  const customers = state.customers.filter((c) => c.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  const totalReceivables = customers.reduce((s, c) => decimalAdd(s, c.balance), 0n);
  const eclProvision = round2((totalReceivables * 2n) / 100n); // 2% ECL matrix sample

  function postLeaseInterestAndAmort(leaseId: string) {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const lease = leases.find((l) => l.id === leaseId);
    if (!lease) return;

    const amort = Number(fromScaledBigInt(round2(lease.rouAsset / lease.months), 2));
    const interest = Number(fromScaledBigInt(round2((lease.leaseLiability * (lease.discountRatePct / 100)) / 12), 2));
    const jeId = 'JE-IFRS16-' + Date.now().toString().slice(-4);

    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `إطفاء وفائدة عقد إيجار IFRS 16 — ${lease.title}`,
          reference: lease.id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: '5201', debit: amort + interest, credit: 0 },
            { accountCode: '1205', debit: 0, credit: amort },
            { accountCode: '2203', debit: 0, credit: interest },
          ],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم ترحيل قيد IFRS 16 (${jeId}) — إطفاء: ${fmt(amort)} + فائدة: ${fmt(interest)}`);
  }

  function postEclProvision() {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const eclNum = Number(fromScaledBigInt(eclProvision, 2));
    if (eclNum <= 0) return setMsg('لا توجد ذمم مدينة لتكوين مخصص ECL');
    const jeId = 'JE-ECL-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: 'تكوين مخصص خسائر ائتمانية متوقعة (IFRS 9 - ECL)',
          reference: jeId,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines: [
            { accountCode: '5201', debit: eclNum, credit: 0 },
            { accountCode: '1104', debit: 0, credit: eclNum },
          ],
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم ترحيل مخصص IFRS 9 ECL (${jeId}) بقيمة ${fmt(eclProvision)}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">📘 محرك معايير التقارير المالية الدولية (IFRS)</h1>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🏢 معيار عقود الإيجار (IFRS 16)</div>
          {leases.map((l) => (
            <div key={l.id} className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold">{l.title}</div>
                <div className="text-[11px] font-mono text-slate-400">حق الانتفاع (1205): {fmt(l.rouAsset)} | التزام (2203): {fmt(l.leaseLiability)}</div>
              </div>
              <button onClick={() => postLeaseInterestAndAmort(l.id)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold">ترحيل الإطفاء الشهري</button>
            </div>
          ))}
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">📉 مخصص الخسائر الائتمانية (IFRS 9 - ECL)</div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono">
            إجمالي الذمم: {fmt(totalReceivables)} {org.baseCurrency} | المخصص المقترح (2%): <span className="text-rose-500 font-bold">{fmt(eclProvision)}</span>
          </div>
          <button onClick={postEclProvision} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">ترحيل قيد مخصص ECL</button>
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
        <div className="font-extrabold text-sm">📑 معيار الاعتراف بالإيرادات (IFRS 15 — الخطوات الخمس)</div>
        <p className="text-slate-500">1. تحديد العقد ← 2. تحديد التزامات الأداء ← 3. تحديد سعر المعاملة ← 4. توزيع السعر ← 5. الاعتراف بالإيراد عند الوفاء (مربوط بوحدة العقود /contracts).</p>
      </div>
    </div>
  );
}

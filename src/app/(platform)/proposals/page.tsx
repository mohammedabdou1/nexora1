'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt, round2 } from '@/lib/decimal';

export default function ProposalsPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const proposals = (state.proposals || []).filter((p) => p.orgId === state.activeOrgId);
  const [liftPct, setLiftPct] = useState('10');
  const [tab, setTab] = useState<'list' | 'intake' | 'video'>('list');
  const [msg, setMsg] = useState('');

  function createProposal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const clientName = String(fd.get('clientName') || '').trim();
    const tier = String(fd.get('tier') || 'متقدمة') as 'أساسية' | 'متقدمة' | 'شاملة';
    const amount = parseFloat(String(fd.get('amount') || '0'));
    if (!clientName || amount <= 0) return;

    const id = 'PRP-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      proposals: [{ id, orgId: prev.activeOrgId, clientName, tier, amount, status: 'Sent' }, ...(prev.proposals || [])],
    }));
    setMsg(`✓ تم إنشاء عرض السعر ${id} مع رابط التوقيع والدفع`);
    e.currentTarget.reset();
  }

  function signAndGenerateInvoice(prpId: string) {
    const p = proposals.find((x) => x.id === prpId);
    if (!p || p.status === 'Signed') return;
    const invId = 'INV-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      proposals: (prev.proposals || []).map((x) => (x.id === prpId ? { ...x, status: 'Signed' } : x)),
      invoices: [
        { id: invId, orgId: prev.activeOrgId, partyName: p.clientName, currency: org.baseCurrency, exchangeRate: 1, netAmount: p.amount, vatAmount: 0, totalAmount: p.amount, paidAmount: 0, status: 'Open' },
        ...prev.invoices,
      ],
    }));
    setMsg(`✓ تم توقيع العرض ${prpId} وتوليد فاتورة الدفعة المقدمة (${invId})`);
  }

  function bulkRenewWithLift() {
    const pct = parseFloat(liftPct || '0');
    updateState((prev) => ({
      ...prev,
      proposals: (prev.proposals || []).map((p) => {
        if (p.orgId !== prev.activeOrgId) return p;
        const lifted = Number(fromScaledBigInt(round2(p.amount * (1 + pct / 100)), 2));
        return { ...p, amount: lifted };
      }),
    }));
    setMsg(`✓ تم تجديد العروض بزيادة ${pct}% بدقة BigInt`);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">✍️ دورة التعاقد الذكية (One-Link Proposal + Sign + Pay)</h1>
        <div className="flex items-center gap-2">
          <input type="number" value={liftPct} onChange={(e) => setLiftPct(e.target.value)} className="w-20 px-2 py-1.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-300 dark:border-slate-700 font-mono" />
          <button onClick={bulkRenewWithLift} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold">تجديد جماعي (+{liftPct}%)</button>
        </div>
      </div>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}

      <div className="flex gap-2">
        <button onClick={() => setTab('list')} className={`px-3 py-1.5 rounded-xl font-bold ${tab === 'list' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800'}`}>العروض والتجديد</button>
        <button onClick={() => setTab('intake')} className={`px-3 py-1.5 rounded-xl font-bold ${tab === 'intake' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800'}`}>استمارات الاستقبال المعبأة مسبقاً</button>
        <button onClick={() => setTab('video')} className={`px-3 py-1.5 rounded-xl font-bold ${tab === 'video' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800'}`}>فيديو تعريفي وقائمة التحقق</button>
      </div>

      {tab === 'intake' && (
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">📋 استمارة استقبال ضريبي معبأة مسبقاً (بيانات الفترة السابقة)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input defaultValue="شركة النيل للتطوير (123456789)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
            <input defaultValue="إيرادات متوقعة: 1,200,000 ج.م" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
          </div>
          <button onClick={() => setMsg('✓ تم حفظ تحديثات استمارة الاستقبال')} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">اعتماد البيانات المحدّثة</button>
        </div>
      )}

      {tab === 'video' && (
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🎥 فيديو تعريفي في العرض + قائمة التحقق الآلية عند القبول</div>
          <div className="p-6 rounded-xl bg-slate-900 text-emerald-400 text-center font-mono">▶ معاينة الفيديو التعريفي للعميل (30 ثانية)</div>
          <div className="space-y-1 font-bold text-emerald-500">
            <div>✓ طلب البطاقة الضريبية</div>
            <div>✓ طلب السجل التجاري</div>
            <div>✓ طلب التوكيل الرسمي</div>
          </div>
        </div>
      )}

      {tab === 'list' && (
      <>
      <form onSubmit={createProposal} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <input name="clientName" required placeholder="اسم العميل" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <select name="tier" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          <option value="أساسية">باقة أساسية</option><option value="متقدمة">باقة متقدمة</option><option value="شاملة">باقة شاملة</option>
        </select>
        <input name="amount" type="number" step="0.01" required placeholder="القيمة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">إنشاء عرض + رابط</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">العرض</th><th className="p-3">العميل</th><th className="p-3">الباقة</th><th className="p-3">القيمة</th><th className="p-3">الحالة</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {proposals.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-bold">{p.id}</td>
                <td className="p-3 font-sans font-bold">{p.clientName}</td>
                <td className="p-3 font-sans">{p.tier}</td>
                <td className="p-3">{fmt(p.amount)} {org.baseCurrency}</td>
                <td className="p-3 font-sans font-bold">{p.status === 'Signed' ? 'موقّع ✓' : 'مرسل'}</td>
                <td className="p-3 font-sans">{p.status !== 'Signed' && <button onClick={() => signAndGenerateInvoice(p.id)} className="px-3 py-1 rounded-lg bg-sky-600 text-white font-bold">محاكاة التوقيع وإصدار الفاتورة</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </>
      )}
    </div>
  );
}

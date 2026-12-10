'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

const SECTORS = ['العيادات والمراكز الطبية', 'المطاعم والكافيهات', 'المقاولات والتطوير العقاري', 'المدارس والأكاديميات', 'اتحاد الشاغلين وجمعيات الملاك'];

export default function ErpVerticalsPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const installments = (state.installments || []).filter((i) => i.orgId === state.activeOrgId);
  const [sector, setSector] = useState(SECTORS[0]);
  const [cartons, setCartons] = useState('10');
  const [piecesPerCarton, setPiecesPerCarton] = useState('24');
  const [msg, setMsg] = useState('');

  function exportPlaybook() {
    const json = JSON.stringify({ sector, rules: state.accountingRules, version: '1.0' }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexora-firm-playbook.json';
    a.click();
    URL.revokeObjectURL(url);
    setMsg('✓ تم تصدير قالب المكتب (JSON)');
  }

  const collectedTotal = state.invoices.filter((i) => i.orgId === state.activeOrgId).reduce((s, i) => s + i.paidAmount, 0);
  const repCommission = Math.round(collectedTotal * 0.02 * 100) / 100;

  function payInstallment(id: string) {
    updateState((prev) => ({
      ...prev,
      installments: (prev.installments || []).map((i) => (i.id === id ? { ...i, status: 'Paid' } : i)),
    }));
    setMsg(`✓ تم تحصيل القسط ${id}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🧩 قدرات ERP العربية المتخصصة (القطاعات والأقساط والعمولات)</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🎯 عمولات المناديب على التحصيل الفعلي (2%)</div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono">
            المحصّل الفعلي: {fmt(collectedTotal)} {org.baseCurrency} | العمولة المستحقة: <span className="text-emerald-500 font-bold">{fmt(repCommission)}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🏭 قوالب القطاعات الجاهزة</div>
          <div className="flex gap-2">
            <select value={sector} onChange={(e) => setSector(e.target.value)} className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
              {SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button onClick={() => setMsg(`✓ تم تفعيل قالب قطاع: ${sector}`)} className="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold">تطبيق القالب</button>
          </div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">📦 تعدد وحدات القياس (Multi-UOM: كرتونة ← قطعة)</div>
          <div className="grid grid-cols-3 gap-2 font-mono">
            <input type="number" value={cartons} onChange={(e) => setCartons(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
            <input type="number" value={piecesPerCarton} onChange={(e) => setPiecesPerCarton(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-navy-950 font-bold text-emerald-500">{(parseInt(cartons || '0', 10) * parseInt(piecesPerCarton || '0', 10))} قطعة</div>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🛠️ عهد الأصول وسوق قوالب المكتب (Playbook Marketplace)</div>
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <span className="text-slate-400">خوادم ومعدات — عهدة: أحمد محمود (صيانة دورية: 2027-01-15)</span>
            <button onClick={exportPlaybook} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold">📥 تصدير Playbook JSON</button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">🎨 مصمم المطبوعات والفواتير (Invoice & Voucher Customizer)</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input defaultValue={org.name} placeholder="ترويسة الشركة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
          <input defaultValue="#10b981" placeholder="لون الهوية" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
          <input defaultValue="حقل مخصص: رقم أمر التوريد" placeholder="حقل مخصص" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">📅 جدول الأقساط والدفعات المجدولة</div>
        <table className="w-full min-w-[560px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">الفاتورة</th><th className="p-3">العميل</th><th className="p-3">الاستحقاق</th><th className="p-3">المبلغ</th><th className="p-3">الحالة</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {installments.map((ins) => (
              <tr key={ins.id}>
                <td className="p-3 font-bold">{ins.invoiceId}</td>
                <td className="p-3 font-sans">{ins.partyName}</td>
                <td className="p-3">{ins.dueDate}</td>
                <td className="p-3">{fmt(ins.amount)} {org.baseCurrency}</td>
                <td className="p-3 font-sans font-bold">{ins.status === 'Paid' ? 'مدفوع ✓' : 'معلّق'}</td>
                <td className="p-3 font-sans">{ins.status !== 'Paid' && <button onClick={() => payInstallment(ins.id)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold">تحصيل القسط</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

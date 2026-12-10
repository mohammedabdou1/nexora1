'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function SalesCrmPage() {
  const { state } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const customers = state.customers.filter((c) => c.orgId === state.activeOrgId);
  const [tier, setTier] = useState<'جملة' | 'نصف جملة' | 'قطاعي' | 'VIP'>('جملة');
  const [qty, setQty] = useState('10');

  const basePrice = 1000;
  const discountPct = tier === 'VIP' ? 15 : tier === 'جملة' ? 10 : tier === 'نصف جملة' ? 5 : 0;
  const unitNet = basePrice * (1 - discountPct / 100);
  const totalNet = unitNet * Math.max(1, parseInt(qty || '1', 10));

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">📈 المبيعات المتقدمة والائتمان وقمع المبيعات</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🏷️ التسعير المتدرج (Tiered & Volume Pricing)</div>
          <div className="grid grid-cols-2 gap-2">
            <select value={tier} onChange={(e) => setTier(e.target.value as 'جملة' | 'نصف جملة' | 'قطاعي' | 'VIP')} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
              <option value="جملة">جملة (خصم 10%)</option>
              <option value="نصف جملة">نصف جملة (خصم 5%)</option>
              <option value="قطاعي">قطاعي (0%)</option>
              <option value="VIP">VIP (خصم 15%)</option>
            </select>
            <input type="number" value={qty} onChange={(e) => setQty(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono" />
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 font-mono font-bold text-blue-600">
            الإجمالي بعد الخصم: {fmt(totalNet)} {org.baseCurrency}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="font-extrabold text-sm">🔻 قمع المبيعات (Sales Funnel)</div>
          <div className="grid grid-cols-5 gap-1 text-center font-bold text-[10px]">
            <div className="p-2 rounded-lg bg-blue-500/10">محتمل (12)</div>
            <div className="p-2 rounded-lg bg-blue-500/20">عرض (8)</div>
            <div className="p-2 rounded-lg bg-blue-500/30">أمر بيع (5)</div>
            <div className="p-2 rounded-lg bg-blue-500/40">فاتورة (4)</div>
            <div className="p-2 rounded-lg bg-blue-600 text-white">محصّل (3)</div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">🛡️ رقابة حد الائتمان ونقاط الولاء</div>
        <table className="w-full min-w-[560px] text-right">
          <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 font-bold">
            <tr><th className="p-3">العميل</th><th className="p-3">الرصيد</th><th className="p-3">الحد الائتماني</th><th className="p-3">نقاط الولاء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {customers.map((c) => (
              <tr key={c.id}><td className="p-3 font-sans font-bold">{c.nameAr}</td><td className="p-3">{fmt(c.balance)}</td><td className="p-3 text-blue-600">{fmt(c.creditLimit)}</td><td className="p-3 font-bold">1,140 نقطة</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

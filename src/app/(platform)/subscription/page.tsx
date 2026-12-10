'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

const PLANS = [
  { id: 'Starter' as const, name: 'الأساسية Starter', price: '499 ج.م / شهر', orgs: '1 منشأة', users: '3 مستخدمين', invoices: '100 فاتورة/شهر', features: 'المحاسبة والضرائب الأساسية' },
  { id: 'Pro' as const, name: 'المتقدمة Pro', price: '1,499 ج.م / شهر', orgs: '3 منشآت', users: '15 مستخدم', invoices: '1,000 فاتورة/شهر', features: 'المخزون FIFO + الشيكات + Copilot' },
  { id: 'Enterprise' as const, name: 'المؤسسات Enterprise', price: '3,999 ج.م / شهر', orgs: 'غير محدود', users: 'غير محدود', invoices: 'غير محدود', features: 'التوحيد المالي + IFRS + التصنيع + ESG' },
];

export default function SubscriptionPage() {
  const { state, updateState } = useNexoraState();
  const [msg, setMsg] = useState('');

  function selectPlan(planId: 'Starter' | 'Pro' | 'Enterprise') {
    updateState((prev) => ({ ...prev, subscriptionPlan: planId }));
    setMsg(`✓ تم تحديث باقة الاشتراك إلى ${planId}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">💎 إدارة خطة الاشتراك والفوترة (Nexora SaaS)</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
        <div><div className="text-slate-400 font-sans">الباقة الحالية</div><div className="text-lg font-extrabold text-nexora-emerald">{state.subscriptionPlan}</div></div>
        <div><div className="text-slate-400 font-sans">المنشآت النشطة</div><div className="text-lg font-extrabold">{state.orgs.length}</div></div>
        <div><div className="text-slate-400 font-sans">الفواتير المسجلة</div><div className="text-lg font-extrabold">{state.invoices.length}</div></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PLANS.map((p) => {
          const active = state.subscriptionPlan === p.id;
          return (
            <div key={p.id} className={`bg-white dark:bg-navy-900 border rounded-2xl p-5 space-y-3 ${active ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200 dark:border-slate-800'}`}>
              <div className="font-extrabold text-base">{p.name}</div>
              <div className="text-lg font-extrabold font-mono text-sky-500">{p.price}</div>
              <ul className="space-y-1 text-slate-500">
                <li>• {p.orgs}</li>
                <li>• {p.users}</li>
                <li>• {p.invoices}</li>
                <li>• {p.features}</li>
              </ul>
              <button
                onClick={() => selectPlan(p.id)}
                disabled={active}
                className={`w-full py-2 rounded-xl font-bold text-white ${active ? 'bg-slate-400 cursor-default' : 'bg-emerald-600 hover:bg-emerald-500'}`}
              >
                {active ? 'الباقة الحالية ✓' : 'ترقية / اختيار الباقة'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

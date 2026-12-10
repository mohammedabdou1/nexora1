'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

export default function NotificationsPage() {
  const { state } = useNexoraState();
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [readIds, setReadIds] = useState<string[]>([]);

  const alerts = [
    ...state.invoices
      .filter((i) => i.orgId === state.activeOrgId && i.status !== 'Paid')
      .map((i) => ({ id: 'AL-INV-' + i.id, level: 'warning' as const, title: `فاتورة مفتوحة بانتظار التحصيل: ${i.id} (${i.partyName})` })),
    ...(state.cheques || [])
      .filter((c) => c.orgId === state.activeOrgId && c.status === 'Pending')
      .map((c) => ({ id: 'AL-CHQ-' + c.id, level: 'critical' as const, title: `شيك قيد الاستحقاق: #${c.chequeNo} (${c.dueDate})` })),
    ...state.inventory
      .filter((it) => it.orgId === state.activeOrgId && Object.values(it.stockByWarehouse).reduce((a, b) => a + b, 0) <= it.reorderLevel)
      .map((it) => ({ id: 'AL-STK-' + it.sku, level: 'critical' as const, title: `صنف وصل لحد إعادة الطلب: ${it.nameAr}` })),
    { id: 'AL-TAX-1', level: 'info' as const, title: 'تذكير: مراجعة الإقرار الضريبي الشهري قبل نهاية الفترة' },
  ];

  const visible = alerts.filter((a) => filter === 'all' || a.level === filter);

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">🔔 مركز الإشعارات والتنبيهات الذكية</h1>
        <div className="flex gap-2">
          {(['all', 'critical', 'warning', 'info'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-xl font-bold ${filter === f ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800'}`}
            >
              {f === 'all' ? 'الكل' : f === 'critical' ? 'حرج' : f === 'warning' ? 'تحذير' : 'معلومة'}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {visible.map((a) => {
          const isRead = readIds.includes(a.id);
          return (
            <div key={a.id} className={`p-4 rounded-2xl border flex items-center justify-between ${isRead ? 'opacity-60 bg-slate-50 dark:bg-navy-950 border-slate-200 dark:border-slate-800' : 'bg-white dark:bg-navy-900 border-slate-200 dark:border-slate-800'}`}>
              <div className="flex items-center gap-3">
                <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${a.level === 'critical' ? 'bg-rose-500/15 text-rose-500' : a.level === 'warning' ? 'bg-amber-500/15 text-amber-500' : 'bg-sky-500/15 text-sky-500'}`}>
                  {a.level === 'critical' ? 'حرج' : a.level === 'warning' ? 'تحذير' : 'معلومة'}
                </span>
                <span className="font-bold">{a.title}</span>
              </div>
              {!isRead && (
                <button onClick={() => setReadIds((prev) => [...prev, a.id])} className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 font-bold text-[10px]">
                  تمييز كمقروء
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

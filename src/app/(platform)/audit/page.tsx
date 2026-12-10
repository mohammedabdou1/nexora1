'use client';

import { useNexoraState } from '@/lib/sandbox-store';

export default function AuditPage() {
  const { state } = useNexoraState();
  const logs = state.auditLogs.filter((l) => l.orgId === state.activeOrgId);

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🛡️ سجل التدقيق وحالة جاهزية النظام</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-navy-900 border border-emerald-500/30 rounded-2xl p-4">
          <div className="font-extrabold text-emerald-500">✓ محرك BigInt Fixed-Point</div>
          <div className="text-slate-400 mt-1">نشط ومفعّل لجميع العمليات المالية</div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-emerald-500/30 rounded-2xl p-4">
          <div className="font-extrabold text-emerald-500">✓ عزل المنشآت (Multi-Tenant)</div>
          <div className="text-slate-400 mt-1">معزول حسب orgId: {state.activeOrgId}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-amber-500/30 rounded-2xl p-4">
          <div className="font-extrabold text-amber-500">⚡ وضع المعاينة المحلي</div>
          <div className="text-slate-400 mt-1">يعمل تلقائياً دون الحاجة لـ DATABASE_URL</div>
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">التوقيت</th><th className="p-3">الإجراء</th><th className="p-3">التفاصيل</th><th className="p-3">المنفّذ</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="p-3 font-mono">{l.at}</td>
                <td className="p-3 font-bold">{l.action}</td>
                <td className="p-3">{l.detail}</td>
                <td className="p-3">{l.actor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

export default function DocumentsPage() {
  const { state } = useNexoraState();
  const customers = state.customers.filter((c) => c.orgId === state.activeOrgId);
  const [docs, setDocs] = useState([
    { id: 'DOC-1', client: customers[0]?.nameAr || 'شركة النيل للتطوير', title: 'كشف حساب بنكي — ديسمبر', status: 'مستلم' as 'مطلوب' | 'مستلم' | 'ناقص', preview: 'ملف PDF — 14 صفحة — البنك الأهلي المصري' },
    { id: 'DOC-2', client: customers[0]?.nameAr || 'شركة النيل للتطوير', title: 'فواتير المشتريات الضريبية', status: 'ناقص' as 'مطلوب' | 'مستلم' | 'ناقص', preview: 'بانتظار رفع العميل' },
    { id: 'DOC-3', client: customers[0]?.nameAr || 'شركة النيل للتطوير', title: 'كشف الرواتب والتأمينات', status: 'مطلوب' as 'مطلوب' | 'مستلم' | 'ناقص', preview: 'قالب شهري متكرر' },
  ]);
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  const receivedCount = docs.filter((d) => d.status === 'مستلم').length;
  const missingCount = docs.filter((d) => d.status !== 'مستلم').length;
  const pct = docs.length > 0 ? Math.round((receivedCount / docs.length) * 100) : 0;

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">📂 تجميع المستندات المؤتمت من العملاء</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"><div className="text-slate-400 font-sans">المطلوبة</div><div className="text-lg font-extrabold mt-1">{docs.length}</div></div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"><div className="text-slate-400 font-sans">المستلمة</div><div className="text-lg font-extrabold text-emerald-500 mt-1">{receivedCount}</div></div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"><div className="text-slate-400 font-sans">الناقصة</div><div className="text-lg font-extrabold text-rose-500 mt-1">{missingCount}</div></div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"><div className="text-slate-400 font-sans">نسبة الاكتمال</div><div className="text-lg font-extrabold text-sky-500 mt-1">{pct}%</div></div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">العميل</th><th className="p-3">المستند</th><th className="p-3">الحالة</th><th className="p-3">إجراءات التذكير والمعاينة</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {docs.map((d) => (
              <tr key={d.id}>
                <td className="p-3 font-bold">{d.client}</td>
                <td className="p-3">{d.title}</td>
                <td className="p-3 font-bold">{d.status}</td>
                <td className="p-3 space-x-1 space-x-reverse">
                  <button onClick={() => setPreviewDoc(d.preview)} className="px-2 py-1 rounded bg-sky-600 text-white font-bold">معاينة</button>
                  <button onClick={() => setMsg(`✓ تم نسخ رابط الرفع المباشر لـ ${d.title}`)} className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-800 font-bold">نسخ الرابط</button>
                  <button onClick={() => setMsg(`✓ تم تجهيز رسالة واتساب رسمية لـ ${d.client}`)} className="px-2 py-1 rounded bg-emerald-600 text-white font-bold">واتساب</button>
                  {d.status !== 'مستلم' && (
                    <button onClick={() => setDocs((p) => p.map((x) => (x.id === d.id ? { ...x, status: 'مستلم' } : x)))} className="px-2 py-1 rounded bg-indigo-600 text-white font-bold">تحديد كمستلم</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {previewDoc && (
        <div className="p-4 rounded-2xl bg-slate-900 text-emerald-400 font-mono">
          معاينة داخلية للمستند: {previewDoc}
        </div>
      )}
    </div>
  );
}

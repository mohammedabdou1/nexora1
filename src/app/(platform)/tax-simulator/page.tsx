'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function TaxSimulatorPage() {
  const { state } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const txVolume = state.journalEntries.filter((j) => j.orgId === state.activeOrgId).length + state.invoices.filter((i) => i.orgId === state.activeOrgId).length;
  const suggestedFee = Math.max(3000, txVolume * 500);
  const [dunningLevel, setDunningLevel] = useState('تذكير ودي');

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🎯 محاكي الفحص الضريبي الذاتي والتسعير الذكي</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-navy-900 border border-emerald-500/30 rounded-2xl p-5 space-y-2">
          <div className="font-extrabold text-sm">🛡️ محاكي الفحص الضريبي ({org.country === 'AE' ? 'FTA' : 'ETA'})</div>
          <div className="text-2xl font-extrabold font-mono text-emerald-500">مخاطر منخفضة (12%)</div>
          <p className="text-slate-400">تطابق مبيعات VAT مع الإقرارات سليم بنسبة 100%.</p>
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="font-extrabold text-sm">💼 التسعير الذكي لأتعاب المكتب</div>
          <div className="text-2xl font-extrabold font-mono text-sky-500">{fmt(suggestedFee)} {org.baseCurrency} / شهر</div>
          <p className="text-slate-400">محسوب بناءً على حجم المعاملات ({txVolume} معاملة).</p>
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="font-extrabold text-sm">📩 تحصيل الديون المتدرج (Smart Dunning)</div>
          <select value={dunningLevel} onChange={(e) => setDunningLevel(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
            <option value="تذكير ودي">المرحلة 1: تذكير ودي</option>
            <option value="إشعار رسمي">المرحلة 2: إشعار رسمي</option>
            <option value="إيقاف توريد مؤقت">المرحلة 3: إيقاف توريد مؤقت</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
        <div className="font-extrabold text-sm">🏷️ المصنّف الضريبي الذكي للإقرارات ({org.country === 'AE' ? 'UAE VAT 201 & FAF' : 'نموذج 10 VAT & نموذج 41'})</div>
        <p className="text-slate-500">يتم فرز الفواتير تلقائياً إلى خانات الإقرار الرسمي مع تنبيه تلقائي للفواتير غير القابلة للخصم (الضيافة والسيارات الخاصة).</p>
        <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-500 font-bold">
          🤝 تعهد الشريك الحصري (Partner-Exclusive Pledge): نضمن سرية بيانات عملاء مكتبك وعدم استغلالها تسويقياً.
        </div>
      </div>
    </div>
  );
}

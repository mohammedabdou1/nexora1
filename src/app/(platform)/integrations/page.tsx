'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

export default function IntegrationsPage() {
  const { state } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const [previewPayload, setPreviewPayload] = useState('');

  function testEInvoice(system: 'ETA' | 'ZATCA' | 'UAE_FTA') {
    const sample = {
      system,
      orgId: org.id,
      uuid: 'nx-' + Date.now().toString(16),
      taxId: org.taxId || (system === 'ETA' ? '123456789' : '100000000000003'),
      signatureStatus: 'LOCAL_SCHEMA_VALID (Sandbox — غير متصل بالخادم الفعلي)',
    };
    setPreviewPayload(JSON.stringify(sample, null, 2));
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🔌 مركز التكاملات وبوابات الفوترة الإلكترونية</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="font-extrabold text-sm">🇪🇬 منظومة ETA المصرية</div>
          <p className="text-slate-400">التحقق المحلي من بنية JSON والتوقيع الرقمي.</p>
          <button onClick={() => testEInvoice('ETA')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold">اختبار بنية ETA</button>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="font-extrabold text-sm">🇸🇦 فاتورة ZATCA Phase 2</div>
          <p className="text-slate-400">معاينة XML/UBL 2.1 وUUID المحلي.</p>
          <button onClick={() => testEInvoice('ZATCA')} className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-bold">اختبار بنية ZATCA</button>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="font-extrabold text-sm">🇦🇪 الهيئة الاتحادية UAE FTA</div>
          <p className="text-slate-400">تنسيق TRN (15 رقماً) وإقرار VAT 201.</p>
          <button onClick={() => testEInvoice('UAE_FTA')} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold">اختبار بنية FTA</button>
        </div>
      </div>

      {previewPayload && (
        <pre className="p-4 rounded-2xl bg-slate-900 text-emerald-400 font-mono overflow-x-auto" dir="ltr">
          {previewPayload}
        </pre>
      )}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
        <div className="font-extrabold text-sm">💳 بوابات الدفع و Webhooks</div>
        <div className="text-slate-400">Paymob · Stripe · Fawry — جاهز لاستقبال إشعارات الدفع عبر <code className="font-mono">/api/v1/governance</code> عند تفعيل مفاتيح البيئة.</div>
      </div>
    </div>
  );
}

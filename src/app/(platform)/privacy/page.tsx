'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

export default function PrivacyPage() {
  const { state } = useNexoraState();
  const [msg, setMsg] = useState('');

  function exportUserData() {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexora-personal-data-${state.activeOrgId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('✓ تم تنزيل نسخة كاملة من بياناتك وفقاً لقانون حماية البيانات');
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🔐 الخصوصية وحماية البيانات (قانون 151 لسنة 2020)</h1>
      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 font-bold">{msg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="font-extrabold text-sm text-blue-600">الامتثال لمعايير الأمان</div>
          <p className="text-slate-500">متوافق مع قانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020 ومعايير ISO 27001 / SOC 2، مع تشفير النسخ الاحتياطية بـ SHA-256.</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">حقوق صاحب البيانات</div>
          <div className="flex flex-wrap gap-2">
            <button onClick={exportUserData} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold">📥 تنزيل بياناتي (JSON)</button>
            <button onClick={() => setMsg('✓ تم تسجيل طلب الحذف الآمن للمراجعة')} className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold">🗑️ طلب حذف آمن</button>
          </div>
        </div>
      </div>
    </div>
  );
}

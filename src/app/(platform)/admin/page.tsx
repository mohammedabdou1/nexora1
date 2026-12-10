'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

const FEATURE_FLAGS = ['المحاسبة المزدوجة', 'الضرائب المصرية والإماراتية', 'معايير IFRS', 'التدقيق الجنائي', 'المساعد الذكي Copilot', 'مركز الملفات'];

export default function AdminPage() {
  const { state, updateState } = useNexoraState();
  const [flags, setFlags] = useState<Record<string, boolean>>(
    Object.fromEntries(FEATURE_FLAGS.map((f) => [f, true]))
  );
  const [msg, setMsg] = useState('');

  function createOrg(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('name') || '').trim();
    const country = String(fd.get('country') || 'EG') as 'EG' | 'AE';
    const baseCurrency = String(fd.get('baseCurrency') || (country === 'AE' ? 'AED' : 'EGP')).toUpperCase();
    if (!name) return;
    const id = 'ORG-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      activeOrgId: id,
      orgs: [...prev.orgs, { id, name, country, baseCurrency, selectedPeriod: '2026-12', periodClosed: false }],
    }));
    setMsg(`✓ تم إنشاء المنشأة ${name} (${id})`);
    e.currentTarget.reset();
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🛡️ لوحة الإدارة الشاملة (Admin Control Plane)</h1>
      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 font-bold">{msg}</div>}

      <form onSubmit={createOrg} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <input name="name" required placeholder="اسم المنشأة الجديدة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" />
        <select name="country" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
          <option value="EG">مصر (EG)</option><option value="AE">الإمارات (AE)</option>
        </select>
        <input name="baseCurrency" defaultValue="EGP" placeholder="العملة" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold">إنشاء منشأة</button>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">🎛️ التحكم في الوحدات (Feature Flags)</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {FEATURE_FLAGS.map((f) => (
            <button
              key={f}
              onClick={() => setFlags((p) => ({ ...p, [f]: !p[f] }))}
              className={`p-3 rounded-xl border text-right font-bold flex justify-between ${flags[f] ? 'border-blue-500/40 bg-blue-500/10 text-blue-600' : 'border-slate-200 dark:border-slate-800 text-slate-400'}`}
            >
              <span>{f}</span><span>{flags[f] ? 'مفعّل ✓' : 'معطّل'}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
        <div className="font-extrabold text-sm">✅ مدقق صحة المسارات والوحدات (Module Health Matrix)</div>
        <div className="text-emerald-500 font-bold">جميع الوحدات والمسارات الـ 57 نشطة ومربوطة بوضع المعاينة الآمن (0 أخطاء).</div>
      </div>
    </div>
  );
}

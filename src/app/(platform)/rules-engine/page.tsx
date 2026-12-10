'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

export default function RulesEnginePage() {
  const { state, updateState } = useNexoraState();
  const rules = (state.accountingRules || []).filter((r) => r.orgId === state.activeOrgId);
  const [testAmount, setTestAmount] = useState('60000');
  const [testCategory, setTestCategory] = useState('توريدات');
  const [simResult, setSimResult] = useState('');

  function toggleRule(id: string) {
    updateState((prev) => ({
      ...prev,
      accountingRules: (prev.accountingRules || []).map((r) => (r.id === id ? { ...r, active: !r.active } : r)),
    }));
  }

  function runSandbox(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(testAmount || '0');
    const triggered: string[] = [];
    rules.filter((r) => r.active).forEach((r) => {
      if (r.conditionField === 'amount' && amt > r.threshold) triggered.push(r.actionLabel);
      if (r.conditionField === 'category' && (testCategory.includes('ضيافة') || testCategory.includes('سيارات'))) triggered.push(r.actionLabel);
    });
    setSimResult(triggered.length > 0 ? `✓ القواعد المطبقة: ${triggered.join(' + ')}` : 'لم تنطبق أي قاعدة استثنائية');
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">⚙️ محرك القواعد المحاسبية والضريبية</h1>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
        {rules.map((r) => (
          <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-navy-950">
            <div><div className="font-bold">{r.name}</div><div className="text-[10px] text-slate-400">الإجراء: {r.actionLabel}</div></div>
            <button onClick={() => toggleRule(r.id)} className={`px-3 py-1 rounded-lg font-bold text-white ${r.active ? 'bg-emerald-600' : 'bg-slate-500'}`}>{r.active ? 'مفعّلة' : 'معطّلة'}</button>
          </div>
        ))}
      </div>

      <form onSubmit={runSandbox} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">🧪 محاكي اختبار القواعد (Rule Sandbox Tester)</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="number" value={testAmount} onChange={(e) => setTestAmount(e.target.value)} placeholder="المبلغ" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
          <select value={testCategory} onChange={(e) => setTestCategory(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
            <option value="توريدات">توريدات</option><option value="ضيافة">ضيافة</option><option value="سيارات">سيارات خاصة</option>
          </select>
          <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold">اختبار المعاملة</button>
        </div>
        {simResult && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{simResult}</div>}
      </form>
    </div>
  );
}

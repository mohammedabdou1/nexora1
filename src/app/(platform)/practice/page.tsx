'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useNexoraState } from '@/lib/sandbox-store';

export default function PracticePage() {
  const router = useRouter();
  const { state, updateState } = useNexoraState();
  const [msg, setMsg] = useState('');

  function switchClient(orgId: string, name: string) {
    updateState((prev) => ({
      ...prev,
      activeOrgId: orgId,
      auditLogs: [{ id: 'AUD-' + Date.now(), orgId, at: '2026-12-10', action: 'تبديل ملف عميل', detail: `الانتقال إلى ${name}`, actor: 'المراجع' }, ...prev.auditLogs],
    }));
    router.push('/');
  }

  function addTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const orgId = String(fd.get('orgId') || state.activeOrgId);
    const title = String(fd.get('title') || '').trim();
    const assignee = String(fd.get('assignee') || '').trim();
    const dueDate = String(fd.get('dueDate') || '2026-12-20');
    if (!title) return;

    updateState((prev) => ({
      ...prev,
      practiceTasks: [{ id: 'TSK-' + Date.now().toString().slice(-4), orgId, title, assignee, dueDate, done: false }, ...(prev.practiceTasks || [])],
    }));
    setMsg(`✓ تم إضافة المهمة: ${title}`);
    e.currentTarget.reset();
  }

  function toggleTask(id: string) {
    updateState((prev) => ({
      ...prev,
      practiceTasks: (prev.practiceTasks || []).map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🏢 إدارة الممارسة المحاسبية للمكاتب والمراجعين</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">📋 مصفوفة الالتزام الضريبي والشهري للعملاء</div>
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">المنشأة</th><th className="p-3">الدولة</th><th className="p-3">إقفال الشهر</th><th className="p-3">القيود المعلّقة</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {state.orgs.map((o) => {
              const drafts = state.journalEntries.filter((j) => j.orgId === o.id && j.status === 'Draft').length;
              return (
                <tr key={o.id}>
                  <td className="p-3 font-bold">{o.name}</td>
                  <td className="p-3 font-mono">{o.country} ({o.country === 'AE' ? 'VAT 201' : 'VAT 14% / 41'})</td>
                  <td className="p-3">{o.periodClosed ? '🔒 مقفل' : '🔓 مفتوح'}</td>
                  <td className="p-3 font-mono font-bold text-amber-500">{drafts}</td>
                  <td className="p-3"><button onClick={() => switchClient(o.id, o.name)} className="px-3 py-1 rounded-lg bg-sky-600 text-white font-bold">فتح الدفاتر</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <form onSubmit={addTask} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <select name="orgId" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          {state.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <input name="title" required placeholder="المهمة الضريبية / المحاسبية" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <input name="assignee" required placeholder="المحاسب المسؤول" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">إضافة مهمة</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
        {(state.practiceTasks || []).map((t) => (
          <div key={t.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950">
            <div><span className={`font-bold ${t.done ? 'line-through text-slate-400' : ''}`}>{t.title}</span> — <span className="text-slate-400">{t.assignee} ({t.dueDate})</span></div>
            <button onClick={() => toggleTask(t.id)} className={`px-2.5 py-1 rounded-lg font-bold text-white ${t.done ? 'bg-slate-500' : 'bg-emerald-600'}`}>{t.done ? 'مكتملة ✓' : 'إنجاز'}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

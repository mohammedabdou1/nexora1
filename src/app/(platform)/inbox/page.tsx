'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

export default function InboxPage() {
  const { state, updateState } = useNexoraState();
  const emails = (state.emails || []).filter((e) => e.orgId === state.activeOrgId);
  const [noteInput, setNoteInput] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');

  function addInternalNote(emailId: string) {
    const text = (noteInput[emailId] || '').trim();
    if (!text) return;
    updateState((prev) => ({
      ...prev,
      emails: (prev.emails || []).map((e) => (e.id === emailId ? { ...e, notes: [...e.notes, text] } : e)),
    }));
    setNoteInput((p) => ({ ...p, [emailId]: '' }));
  }

  function convertToTask(emailId: string, subject: string, assignee: string) {
    const taskId = 'TSK-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      emails: (prev.emails || []).map((e) => (e.id === emailId ? { ...e, convertedTaskId: taskId } : e)),
      practiceTasks: [{ id: taskId, orgId: prev.activeOrgId, title: subject, assignee, dueDate: '2026-12-20', done: false }, ...(prev.practiceTasks || [])],
    }));
    setMsg(`✓ تم تحويل البريد إلى مهمة (${taskId}) في إدارة الممارسة`);
  }

  function summarizeThread(emailId: string, body: string, notes: string[]) {
    setSummary((p) => ({
      ...p,
      [emailId]: `1) طلب العميل: ${body.slice(0, 60)}...\n2) الملاحظات الداخلية: ${notes.length} تعليق\n3) الإجراء المقترح: المراجعة والترحيل قبل إقفال الفترة.`,
    }));
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">📥 صندوق الفرز المشترك للبريد الإلكتروني</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="font-extrabold sm:col-span-3">📊 تخطيط السعة التشغيلية للفريق (Capacity Planning)</div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono">أحمد محمود: <span className="text-emerald-500 font-bold">28 / 40 ساعة</span></div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono">سارة علي: <span className="text-amber-500 font-bold">34 / 40 ساعة</span></div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono">محمد عبده: <span className="text-sky-500 font-bold">16 / 40 ساعة</span></div>
      </div>

      <div className="space-y-4">
        {emails.map((e) => (
          <div key={e.id} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-extrabold text-sm">{e.subject}</div>
                <div className="text-slate-400 font-mono">من: {e.from} · المسؤول: {e.assignee}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => summarizeThread(e.id, e.body, e.notes)} className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-bold">✨ ملخص الذكاء الاصطناعي</button>
                {!e.convertedTaskId ? (
                  <button onClick={() => convertToTask(e.id, e.subject, e.assignee)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold">تحويل لمهمة</button>
                ) : (
                  <span className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold">مهمة: {e.convertedTaskId} ✓</span>
                )}
              </div>
            </div>
            <p className="text-slate-600 dark:text-slate-300">{e.body}</p>
            {summary[e.id] && <pre className="p-3 rounded-xl bg-sky-500/10 whitespace-pre-wrap font-sans">{summary[e.id]}</pre>}
            <div className="space-y-1">
              {e.notes.map((n, i) => <div key={i} className="p-2 rounded-lg bg-slate-50 dark:bg-navy-950 text-amber-600 dark:text-amber-400">💬 {n}</div>)}
            </div>
            <div className="flex gap-2">
              <input value={noteInput[e.id] || ''} onChange={(ev) => setNoteInput((p) => ({ ...p, [e.id]: ev.target.value }))} placeholder="أضف تعليقاً داخلياً (@mention)..." className="flex-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
              <button onClick={() => addInternalNote(e.id)} className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">إضافة</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

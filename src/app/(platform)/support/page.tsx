'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

export default function SupportPage() {
  const { state } = useNexoraState();
  const [tickets, setTickets] = useState([
    { id: 'TKT-101', subject: 'استفسار حول مطابقة نموذج 41', status: 'مفتوحة', date: '2026-12-10' },
  ]);
  const [subject, setSubject] = useState('');
  const [msg, setMsg] = useState('');

  function createTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim()) return;
    const id = 'TKT-' + Date.now().toString().slice(-4);
    setTickets((p) => [{ id, subject: subject.trim(), status: 'مفتوحة', date: '2026-12-10' }, ...p]);
    setSubject('');
    setMsg(`✓ تم فتح تذكرة الدعم الفني (${id})`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🎧 مركز الدعم الفني والتذاكر وبرنامج الإحالة</h1>
      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 font-bold">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={createTicket} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🎫 فتح تذكرة دعم فني جديدة</div>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="عنوان المشكلة أو الاستفسار..." className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold">إرسال التذكرة</button>
        </form>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm">🎁 برنامج الإحالة (Referral Program)</div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 font-mono text-blue-600">
            https://nexora.erp/ref/{state.activeOrgId}
          </div>
          <div className="text-slate-500">الدعوات الناجحة: 2 · الرصيد المكتسب: 1,000 ج.م</div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-right">
          <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 font-bold">
            <tr><th className="p-3">التذكرة</th><th className="p-3">الموضوع</th><th className="p-3">الحالة</th><th className="p-3">التاريخ</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {tickets.map((t) => (
              <tr key={t.id}><td className="p-3 font-bold">{t.id}</td><td className="p-3 font-sans">{t.subject}</td><td className="p-3 font-sans text-blue-600 font-bold">{t.status}</td><td className="p-3">{t.date}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

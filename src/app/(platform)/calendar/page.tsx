'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

export default function CalendarPage() {
  const { state } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const [customEvents, setCustomEvents] = useState<Array<{ title: string; date: string; type: string }>>([]);

  const baseDeadlines =
    org.country === 'AE'
      ? [
          { title: 'إقرار ضريبة القيمة المضافة UAE VAT 201', date: '2026-12-28', type: 'ضريبي' },
          { title: 'إقفال الفترة المحاسبية الشهرية', date: '2026-12-31', type: 'محاسبي' },
        ]
      : [
          { title: 'توريد التأمينات الاجتماعية (استمارة 2)', date: '2026-12-15', type: 'تأمينات' },
          { title: 'إقرار ضريبة القيمة المضافة الشهري (VAT 14%)', date: '2026-12-31', type: 'ضريبي' },
          { title: 'نموذج 41 للخصم والتحصيل (ربع سنوي)', date: '2027-01-31', type: 'ضريبي' },
        ];

  const allEvents = [...baseDeadlines, ...customEvents];

  function addEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get('title') || '').trim();
    const date = String(fd.get('date') || '2026-12-20');
    const type = String(fd.get('type') || 'إداري');
    if (!title) return;
    setCustomEvents((prev) => [...prev, { title, date, type }]);
    e.currentTarget.reset();
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">📅 التقويم الضريبي والتنظيمي ({org.country === 'AE' ? 'الإمارات' : 'مصر'})</h1>

      <form onSubmit={addEvent} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <input name="title" required placeholder="عنوان الموعد الضريبي / الإداري" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <input name="date" type="date" defaultValue="2026-12-20" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <select name="type" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          <option value="ضريبي">ضريبي</option><option value="إداري">إداري</option><option value="محاسبي">محاسبي</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">إضافة موعد جديد</button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {allEvents.map((d, i) => {
          const dayName = new Date(d.date).toLocaleDateString('ar-EG', { weekday: 'long' });
          return (
            <div key={i} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              <div className="text-[10px] font-bold text-sky-500">{d.type}</div>
              <div className="font-extrabold text-sm">{d.title}</div>
              <div className="font-mono text-slate-400">{dayName} — {d.date}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

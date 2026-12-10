'use client';

import { useState } from 'react';
import { fmt } from '@/lib/decimal';

export default function GovPublicPage() {
  const [chapters, setChapters] = useState([
    { code: 'الباب الأول', name: 'الأجور وتعويضات العاملين', allocated: 5000000, encumbered: 3200000 },
    { code: 'الباب الثاني', name: 'شراء السلع والخدمات', allocated: 2000000, encumbered: 850000 },
    { code: 'الباب الثالث', name: 'الفوائد', allocated: 500000, encumbered: 100000 },
    { code: 'الباب الرابع', name: 'الدعم والمنح والمزايا الاجتماعية', allocated: 1200000, encumbered: 400000 },
    { code: 'الباب الخامس', name: 'المصروفات الأخرى', allocated: 300000, encumbered: 50000 },
    { code: 'الباب السادس', name: 'شراء الأصول غير المالية (الاستثمارات)', allocated: 3000000, encumbered: 1500000 },
  ]);
  const [msg, setMsg] = useState('');

  function reserveEncumbrance(idx: number) {
    setChapters((prev) => prev.map((c, i) => (i === idx && c.encumbered + 50000 <= c.allocated ? { ...c, encumbered: c.encumbered + 50000 } : c)));
    setMsg(`✓ تم حجز اعتماد مالي (50,000) في ${chapters[idx].code}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🏛️ المؤسسات الحكومية والقطاع العام (الموازنة العامة)</h1>
      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 font-bold">{msg}</div>}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 font-bold">
            <tr><th className="p-3">الباب</th><th className="p-3">البيان</th><th className="p-3">المخصص</th><th className="p-3">المحجوز (Encumbrance)</th><th className="p-3">المتبقي</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {chapters.map((c, i) => (
              <tr key={c.code}>
                <td className="p-3 font-sans font-bold">{c.code}</td>
                <td className="p-3 font-sans">{c.name}</td>
                <td className="p-3">{fmt(c.allocated)}</td>
                <td className="p-3 text-amber-500">{fmt(c.encumbered)}</td>
                <td className="p-3 text-blue-600 font-bold">{fmt(c.allocated - c.encumbered)}</td>
                <td className="p-3 font-sans"><button onClick={() => reserveEncumbrance(i)} className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold">حجز اعتماد</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

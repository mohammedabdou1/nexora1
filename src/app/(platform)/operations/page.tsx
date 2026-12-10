'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function OperationsPage() {
  const { state, updateState } = useNexoraState();
  const items = state.inventory.filter((i) => i.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  function transferStock(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const sku = String(fd.get('sku') || '');
    const fromW = String(fd.get('fromW') || 'مخزن القاهرة الرئيسي');
    const toW = String(fd.get('toW') || 'مخزن الإسكندرية');
    const qty = parseInt(String(fd.get('qty') || '0'), 10);
    if (fromW === toW || qty <= 0) return setMsg('⛔ يرجى اختيار مستودعين مختلفين وكمية موجبة');

    const item = items.find((i) => i.sku === sku);
    if (!item || (item.stockByWarehouse[fromW] || 0) < qty) {
      return setMsg('⛔ الرصيد المتاح في المستودع المصدر غير كافٍ');
    }

    updateState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((it) =>
        it.sku === sku && it.orgId === prev.activeOrgId
          ? {
              ...it,
              stockByWarehouse: {
                ...it.stockByWarehouse,
                [fromW]: (it.stockByWarehouse[fromW] || 0) - qty,
                [toW]: (it.stockByWarehouse[toW] || 0) + qty,
              },
            }
          : it
      ),
    }));
    setMsg(`✓ تم تحويل ${qty} وحدة من ${fromW} إلى ${toW}`);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🏭 المخزون FIFO وتحويل المستودعات</h1>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <form onSubmit={transferStock} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <select name="sku" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          {items.map((i) => <option key={i.sku} value={i.sku}>{i.sku} — {i.nameAr}</option>)}
        </select>
        <select name="fromW" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          <option value="مخزن القاهرة الرئيسي">مخزن القاهرة الرئيسي</option>
          <option value="مخزن الإسكندرية">مخزن الإسكندرية</option>
        </select>
        <select name="toW" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          <option value="مخزن الإسكندرية">مخزن الإسكندرية</option>
          <option value="مخزن القاهرة الرئيسي">مخزن القاهرة الرئيسي</option>
        </select>
        <input name="qty" type="number" min={1} defaultValue={1} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">تحويل FIFO</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">SKU</th><th className="p-3">الصنف</th><th className="p-3">تكلفة الوحدة</th><th className="p-3">أرصدة المستودعات</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {items.map((it) => (
              <tr key={it.sku}>
                <td className="p-3 font-bold">{it.sku}</td>
                <td className="p-3 font-sans font-bold">{it.nameAr}</td>
                <td className="p-3">{fmt(it.unitCost)} EGP</td>
                <td className="p-3 font-sans">{Object.entries(it.stockByWarehouse).map(([w, q]) => `${w}: ${q}`).join(' | ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

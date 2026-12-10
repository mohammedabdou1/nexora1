'use client';

import { useState } from 'react';
import { useNexoraState, type Cheque } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';

export default function ChequesPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const cheques = (state.cheques || []).filter((c) => c.orgId === state.activeOrgId);
  const [msg, setMsg] = useState('');

  const dueSoon = cheques.filter((c) => {
    if (c.status !== 'Pending') return false;
    const diffDays = (new Date(c.dueDate).getTime() - new Date('2026-12-10').getTime()) / 86_400_000;
    return diffDays >= 0 && diffDays <= 7;
  });

  function addCheque(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const fd = new FormData(e.currentTarget);
    const direction = (String(fd.get('direction') || 'in') as 'in' | 'out');
    const chequeNo = String(fd.get('chequeNo') || '').trim();
    const bankName = String(fd.get('bankName') || '').trim();
    const partyName = String(fd.get('partyName') || '').trim();
    const dueDate = String(fd.get('dueDate') || '2026-12-15');
    const amount = parseFloat(String(fd.get('amount') || '0'));
    if (!chequeNo || !partyName || amount <= 0) return;

    const id = 'CHQ-' + Date.now().toString().slice(-4);
    const jeId = 'JE-CHQ-' + Date.now().toString().slice(-4);
    const lines = direction === 'in'
      ? [{ accountCode: '1105', debit: amount, credit: 0 }, { accountCode: '1104', debit: 0, credit: amount }]
      : [{ accountCode: '2101', debit: amount, credit: 0 }, { accountCode: '2102', debit: 0, credit: amount }];

    updateState((prev) => ({
      ...prev,
      cheques: [{ id, orgId: prev.activeOrgId, direction, chequeNo, bankName, partyName, dueDate, amount, currency: org.baseCurrency, status: 'Pending' }, ...(prev.cheques || [])],
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `${direction === 'in' ? 'استلام شيك وارد' : 'إصدار شيك صادر'} #${chequeNo} — ${partyName}`,
          reference: id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines,
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم تسجيل الشيك #${chequeNo} وترحيل القيد (${jeId})`);
    e.currentTarget.reset();
  }

  function updateChequeStatus(c: Cheque, nextStatus: 'Collected' | 'Bounced' | 'Paid') {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    if (c.status !== 'Pending') return;
    const jeId = 'JE-CHQ-' + Date.now().toString().slice(-4);
    const lines =
      nextStatus === 'Collected'
        ? [{ accountCode: '1101', debit: c.amount, credit: 0 }, { accountCode: '1105', debit: 0, credit: c.amount }]
        : nextStatus === 'Bounced'
          ? [{ accountCode: '1104', debit: c.amount, credit: 0 }, { accountCode: '1105', debit: 0, credit: c.amount }]
          : [{ accountCode: '2102', debit: c.amount, credit: 0 }, { accountCode: '1101', debit: 0, credit: c.amount }];

    updateState((prev) => ({
      ...prev,
      cheques: (prev.cheques || []).map((x) => (x.id === c.id ? { ...x, status: nextStatus } : x)),
      journalEntries: [
        {
          id: jeId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `${nextStatus === 'Collected' ? 'تحصيل شيك' : nextStatus === 'Bounced' ? 'ارتداد شيك' : 'صرف شيك صادر'} #${c.chequeNo}`,
          reference: c.id,
          status: 'Posted',
          createdBy: 'أحمد محمود',
          approvedBy: 'سارة علي',
          lines,
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم تحديث حالة الشيك #${c.chequeNo} (${nextStatus}) وترحيل القيد (${jeId})`);
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">💳 إدارة الشيكات وأوراق القبض والدفع</h1>
        {dueSoon.length > 0 && (
          <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-500 font-bold">
            ⏰ {dueSoon.length} شيك مستحق خلال 7 أيام
          </span>
        )}
      </div>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <form onSubmit={addCheque} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <select name="direction" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          <option value="in">شيك وارد (أوراق قبض 1105)</option>
          <option value="out">شيك صادر (أوراق دفع 2102)</option>
        </select>
        <input name="chequeNo" required placeholder="رقم الشيك" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <input name="bankName" required placeholder="البنك المسحوب عليه" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <input name="partyName" required placeholder="العميل / المورد" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <input name="dueDate" type="date" defaultValue="2026-12-15" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <input name="amount" type="number" step="0.01" required placeholder="المبلغ" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <button type="submit" className="sm:col-span-3 py-2.5 rounded-xl bg-emerald-600 text-white font-bold">تسجيل الشيك وترحيل القيد</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">النوع</th><th className="p-3">رقم الشيك</th><th className="p-3">الطرف</th><th className="p-3">الاستحقاق</th><th className="p-3">المبلغ</th><th className="p-3">الحالة</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
            {cheques.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-sans font-bold">{c.direction === 'in' ? 'وارد' : 'صادر'}</td>
                <td className="p-3">{c.chequeNo}</td>
                <td className="p-3 font-sans">{c.partyName}</td>
                <td className="p-3">{c.dueDate}</td>
                <td className="p-3 font-bold">{fmt(c.amount)} {c.currency}</td>
                <td className="p-3 font-sans font-bold">{c.status}</td>
                <td className="p-3 font-sans space-x-1 space-x-reverse">
                  {c.status === 'Pending' && c.direction === 'in' && (
                    <>
                      <button onClick={() => updateChequeStatus(c, 'Collected')} className="px-2 py-1 rounded bg-emerald-600 text-white font-bold">تحصيل</button>
                      <button onClick={() => updateChequeStatus(c, 'Bounced')} className="px-2 py-1 rounded bg-rose-600 text-white font-bold">ارتداد</button>
                    </>
                  )}
                  {c.status === 'Pending' && c.direction === 'out' && (
                    <button onClick={() => updateChequeStatus(c, 'Paid')} className="px-2 py-1 rounded bg-sky-600 text-white font-bold">صرف</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

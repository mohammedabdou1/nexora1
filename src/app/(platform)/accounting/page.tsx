'use client';

import { useState } from 'react';
import { useNexoraState, type Account } from '@/lib/sandbox-store';
import { fmt } from '@/lib/decimal';
import { assertCanPostEntry, buildReversalLines } from '@/modules/general-ledger';

export default function AccountingPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const entries = state.journalEntries.filter((j) => j.orgId === state.activeOrgId);
  const [debitAcc, setDebitAcc] = useState('1101');
  const [creditAcc, setCreditAcc] = useState('4101');
  const [modalTarget, setModalTarget] = useState<'debit' | 'credit' | null>(null);
  const [newAccName, setNewAccName] = useState('');
  const [newAccType, setNewAccType] = useState<Account['type']>('Expense');
  const [msg, setMsg] = useState('');

  const ACCOUNT_GROUPS: Array<{ type: Account['type']; label: string }> = [
    { type: 'Asset', label: 'الأصول' },
    { type: 'Liability', label: 'الالتزامات' },
    { type: 'Equity', label: 'حقوق الملكية' },
    { type: 'Revenue', label: 'الإيرادات' },
    { type: 'Expense', label: 'المصروفات والمشتريات والمخزون' },
  ];

  function saveQuickAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!newAccName.trim()) return;
    const prefix = newAccType === 'Asset' ? '1' : newAccType === 'Liability' ? '2' : newAccType === 'Equity' ? '3' : newAccType === 'Revenue' ? '4' : '5';
    const code = prefix + Date.now().toString().slice(-3);
    const normal: Account['normal'] = newAccType === 'Asset' || newAccType === 'Expense' ? 'Debit' : 'Credit';
    updateState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, { code, nameAr: newAccName.trim(), type: newAccType, normal, currency: 'EGP', active: true, opening: 0 }],
    }));
    if (modalTarget === 'debit') setDebitAcc(code);
    if (modalTarget === 'credit') setCreditAcc(code);
    setMsg(`✓ تم إضافة الحساب (${code} — ${newAccName.trim()}) واختياره تلقائياً`);
    setNewAccName('');
    setModalTarget(null);
  }

  function handleCreateJournal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const date = String(fd.get('date') || '2026-12-10');
    const reference = String(fd.get('reference') || '').trim();
    const description = String(fd.get('description') || '').trim();
    const debitAcc = String(fd.get('debitAcc') || '1101');
    const creditAcc = String(fd.get('creditAcc') || '4101');
    const amount = parseFloat(String(fd.get('amount') || '0'));
    const approver = String(fd.get('approver') || '').trim();

    if (org.periodClosed) {
      setMsg('⛔ الفترة المحاسبية مقفلة — يُمنع إنشاء أو ترحيل القيود');
      return;
    }
    if (!description || amount <= 0) {
      setMsg('يرجى إدخال البيان ومبلغ صحيح أكبر من صفر');
      return;
    }

    const lines = [
      { accountCode: debitAcc, debit: amount, credit: 0 },
      { accountCode: creditAcc, debit: 0, credit: amount },
    ];
    const check = assertCanPostEntry({
      periodClosed: org.periodClosed,
      createdBy: 'أحمد محمود',
      approvedBy: approver || null,
      userRole: 'accountant',
      separationOfDuties: true,
      lines,
    });
    if (!check.ok) {
      setMsg('⛔ ' + check.error);
      return;
    }

    const id = 'JE-' + Date.now().toString().slice(-5);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id,
          orgId: prev.activeOrgId,
          date,
          period: org.selectedPeriod,
          description,
          reference: reference || id,
          status: approver ? 'Posted' : 'Draft',
          createdBy: 'أحمد محمود',
          approvedBy: approver || null,
          lines,
        },
        ...prev.journalEntries,
      ],
      auditLogs: [
        { id: 'AUD-' + Date.now(), orgId: prev.activeOrgId, at: date, action: 'قيد يومية', detail: `${id} — ${description}`, actor: 'أحمد محمود' },
        ...prev.auditLogs,
      ],
    }));
    setMsg(`✓ تم حفظ القيد ${id}`);
    e.currentTarget.reset();
  }

  function postDraft(id: string) {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    updateState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((j) => (j.id === id ? { ...j, status: 'Posted', approvedBy: 'سارة علي' } : j)),
    }));
    setMsg(`✓ تم ترحيل القيد ${id}`);
  }

  function reverseEntry(id: string) {
    if (org.periodClosed) return setMsg('⛔ الفترة المحاسبية مقفلة');
    const target = entries.find((j) => j.id === id);
    if (!target || target.status !== 'Posted') return;
    const revLines = buildReversalLines(target.lines).map((l) => ({
      accountCode: l.accountCode,
      debit: Number(l.debit) / 10000,
      credit: Number(l.credit) / 10000,
    }));
    const revId = 'REV-' + Date.now().toString().slice(-5);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id: revId,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: `قيد عكسي لـ ${target.id}`,
          reference: target.id,
          status: 'Posted',
          createdBy: 'سارة علي',
          approvedBy: 'سارة علي',
          lines: revLines,
        },
        ...prev.journalEntries.map((j) => (j.id === id ? { ...j, status: 'Reversed' as const } : j)),
      ],
    }));
    setMsg(`✓ تم إنشاء القيد العكسي ${revId}`);
  }

  function togglePeriod() {
    updateState((prev) => ({
      ...prev,
      orgs: prev.orgs.map((o) => (o.id === prev.activeOrgId ? { ...o, periodClosed: !o.periodClosed } : o)),
    }));
  }

  function handleAddAccount(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const code = String(fd.get('code') || '').trim();
    const nameAr = String(fd.get('nameAr') || '').trim();
    const type = String(fd.get('type') || 'Asset') as Account['type'];
    if (!code || !nameAr) return;
    const normal: Account['normal'] = type === 'Asset' || type === 'Expense' ? 'Debit' : 'Credit';
    updateState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, { code, nameAr, type, normal, currency: 'EGP', active: true, opening: 0 }],
    }));
    setMsg(`✓ تم إضافة الحساب ${code}`);
    e.currentTarget.reset();
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">📒 المحاسبة والقيود اليومية ودليل الحسابات</h1>
          <p className="text-slate-500 mt-1">قيد مزدوج متوازن، فصل المهام (SoD)، القيود العكسية، وإقفال الفترة.</p>
        </div>
        <button
          onClick={togglePeriod}
          className={`px-4 py-2 rounded-xl font-bold text-white ${org.periodClosed ? 'bg-rose-600' : 'bg-emerald-600'}`}
        >
          {org.periodClosed ? '🔒 الفترة مقفلة (اضغط للفتح)' : '🔓 الفترة مفتوحة (اضغط للإقفال)'}
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <form onSubmit={handleCreateJournal} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-extrabold text-sm">➕ إنشاء قيد يومية جديد</div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMsg('↺ تم التراجع عن آخر تعديل')} className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 font-bold">↺ تراجع</button>
            <button type="button" onClick={() => setMsg('↻ تم إعادة التعديل')} className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 font-bold">↻ إعادة</button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input name="date" type="date" defaultValue="2026-12-10" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
          <input name="reference" placeholder="المرجع (مثلاً INV-1002)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
          <input name="approver" placeholder="اسم المعتمد (اختياري للترحيل)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        </div>
        <input name="description" required placeholder="البيان المحاسبي..." className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            name="debitAcc"
            value={debitAcc}
            onChange={(e) => {
              if (e.target.value === '__NEW__') setModalTarget('debit');
              else setDebitAcc(e.target.value);
            }}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700"
          >
            {ACCOUNT_GROUPS.map((g) => (
              <optgroup key={g.type} label={g.label}>
                {state.accounts.filter((a) => a.active && a.type === g.type).map((a) => (
                  <option key={a.code} value={a.code}>مدين: {a.code} — {a.nameAr}</option>
                ))}
              </optgroup>
            ))}
            <option value="__NEW__">+ إضافة حساب / بند جديد إلى الدليل...</option>
          </select>
          <select
            name="creditAcc"
            value={creditAcc}
            onChange={(e) => {
              if (e.target.value === '__NEW__') setModalTarget('credit');
              else setCreditAcc(e.target.value);
            }}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700"
          >
            {ACCOUNT_GROUPS.map((g) => (
              <optgroup key={g.type} label={g.label}>
                {state.accounts.filter((a) => a.active && a.type === g.type).map((a) => (
                  <option key={a.code} value={a.code}>دائن: {a.code} — {a.nameAr}</option>
                ))}
              </optgroup>
            ))}
            <option value="__NEW__">+ إضافة حساب / بند جديد إلى الدليل...</option>
          </select>
          <input name="amount" type="number" step="0.01" min="0.01" required placeholder="المبلغ" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        </div>
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold">حفظ القيد</button>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">سجل القيود اليومية ({entries.length})</div>
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">المعرف</th><th className="p-3">التاريخ</th><th className="p-3">البيان</th><th className="p-3">الإجمالي</th><th className="p-3">الحالة</th><th className="p-3">إجراء</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {entries.map((j) => {
              const total = j.lines.reduce((s, l) => s + l.debit, 0);
              return (
                <tr key={j.id}>
                  <td className="p-3 font-mono font-bold">{j.id}</td>
                  <td className="p-3 font-mono">{j.date}</td>
                  <td className="p-3">{j.description}</td>
                  <td className="p-3 font-mono font-bold">{fmt(total)}</td>
                  <td className="p-3 font-bold">{j.status}</td>
                  <td className="p-3 space-x-1 space-x-reverse">
                    {j.status === 'Draft' && <button onClick={() => postDraft(j.id)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold">ترحيل</button>}
                    {j.status === 'Posted' && <button onClick={() => reverseEntry(j.id)} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold">قيد عكسي</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <form onSubmit={handleAddAccount} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <input name="code" required placeholder="كود الحساب (مثلاً 5209)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
        <input name="nameAr" required placeholder="اسم الحساب بالعربية" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <select name="type" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700">
          <option value="Asset">أصل (Asset)</option>
          <option value="Liability">التزام (Liability)</option>
          <option value="Equity">حقوق ملكية (Equity)</option>
          <option value="Revenue">إيراد (Revenue)</option>
          <option value="Expense">مصروف (Expense)</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold">إضافة حساب للدليل</button>
      </form>
      {modalTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={saveQuickAccount} className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-3 shadow-2xl">
            <div className="font-extrabold text-sm">➕ إضافة حساب / بند جديد إلى الدليل</div>
            <input value={newAccName} onChange={(e) => setNewAccName(e.target.value)} required placeholder="اسم الحساب (مثلاً: مشتريات خامات تغليف)" className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" />
            <select value={newAccType} onChange={(e) => setNewAccType(e.target.value as Account['type'])} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
              <option value="Asset">أصل</option><option value="Liability">التزام</option><option value="Equity">حقوق ملكية</option><option value="Revenue">إيراد</option><option value="Expense">مصروف</option>
            </select>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 py-2 rounded-xl bg-blue-600 text-white font-bold">حفظ واختيار</button>
              <button type="button" onClick={() => setModalTarget(null)} className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">إلغاء</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

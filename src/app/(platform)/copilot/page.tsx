'use client';

import { useState } from 'react';
import { computeTrialBalance, useNexoraState } from '@/lib/sandbox-store';
import { fmt, fromScaledBigInt } from '@/lib/decimal';
import { computeVat14 } from '@/modules/egyptian-tax';

export default function CopilotPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const tb = computeTrialBalance(state);
  const [prompt, setPrompt] = useState('شراء أجهزة كمبيوتر بقيمة 25000 جنيه نقداً شاملة 14% ضريبة قيمة مضافة');
  const [suggested, setSuggested] = useState<{
    description: string;
    lines: Array<{ accountCode: string; debit: number; credit: number }>;
  } | null>(null);
  const [msg, setMsg] = useState('');

  const openInvoices = state.invoices.filter((i) => i.orgId === state.activeOrgId && i.status !== 'Paid').length;
  const dueCheques = (state.cheques || []).filter((c) => c.orgId === state.activeOrgId && c.status === 'Pending').length;
  const actualExp = tb.rows.filter((r) => r.account.type === 'Expense').reduce((s, r) => s + r.closingBalance, 0);
  const overBudget = state.budgets.filter((b) => b.orgId === state.activeOrgId && b.allocated > 0 && actualExp / b.allocated >= 0.85).length;

  function analyzePrompt(e: React.FormEvent) {
    e.preventDefault();
    const numMatch = prompt.match(/(\d+(?:\.\d+)?)/);
    const amount = numMatch ? parseFloat(numMatch[1]) : 10000;
    const isIncl = prompt.includes('شامل');
    const isPurchase = prompt.includes('شراء') || prompt.includes('مصروف');
    const vatRate = org.country === 'AE' ? 0.05 : 0.14;

    let net = amount;
    let vat = Math.round(amount * vatRate * 100) / 100;
    let total = net + vat;
    if (org.country === 'EG' && isIncl) {
      const res = computeVat14(amount, 'incl');
      net = Number(fromScaledBigInt(res.net, 2));
      vat = Number(fromScaledBigInt(res.vat, 2));
      total = Number(fromScaledBigInt(res.total, 2));
    }

    const lines = isPurchase
      ? [
          { accountCode: prompt.includes('أجهزة') ? '1201' : '5201', debit: net, credit: 0 },
          { accountCode: '1108', debit: vat, credit: 0 },
          { accountCode: prompt.includes('نقد') ? '1110' : '1101', debit: 0, credit: total },
        ]
      : [
          { accountCode: '1104', debit: total, credit: 0 },
          { accountCode: '4101', debit: 0, credit: net },
          { accountCode: '2105', debit: 0, credit: vat },
        ];

    setSuggested({ description: prompt, lines });
  }

  function approveAsDraft() {
    if (!suggested) return;
    const id = 'JE-AI-' + Date.now().toString().slice(-4);
    updateState((prev) => ({
      ...prev,
      journalEntries: [
        {
          id,
          orgId: prev.activeOrgId,
          date: '2026-12-10',
          period: org.selectedPeriod,
          description: suggested.description,
          reference: id,
          status: 'Draft',
          createdBy: 'Nexora Copilot',
          approvedBy: null,
          lines: suggested.lines,
        },
        ...prev.journalEntries,
      ],
    }));
    setMsg(`✓ تم اعتماد القيد المقترح كمسودة (${id})`);
    setSuggested(null);
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🤖 المساعد المحاسبي الذكي (Nexora AI Copilot)</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-bold">{msg}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400">فواتير بانتظار التحصيل</div>
          <div className="text-xl font-extrabold font-mono text-amber-500 mt-1">{openInvoices}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400">شيكات تحت التحصيل / الدفع</div>
          <div className="text-xl font-extrabold font-mono text-sky-500 mt-1">{dueCheques}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-400">موازنات تجاوزت 85%</div>
          <div className="text-xl font-extrabold font-mono text-rose-500 mt-1">{overBudget}</div>
        </div>
      </div>

      <form onSubmit={analyzePrompt} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">✨ مولّد القيود الذكي باللغة العربية</div>
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" />
        <button type="submit" className="px-5 py-2 rounded-xl bg-sky-600 text-white font-bold">تحليل واقتراح القيد</button>
      </form>

      {suggested && (
        <div className="bg-white dark:bg-navy-900 border border-emerald-500/40 rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-sm text-emerald-500">القيد المقترح: {suggested.description}</div>
          <div className="space-y-1 font-mono">
            {suggested.lines.map((l, i) => (
              <div key={i} className="flex justify-between p-2 rounded-lg bg-slate-50 dark:bg-navy-950">
                <span>حساب {l.accountCode}</span>
                <span>مدين: {fmt(l.debit)} | دائن: {fmt(l.credit)}</span>
              </div>
            ))}
          </div>
          <button onClick={approveAsDraft} className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold">اعتماد كمسودة</button>
        </div>
      )}
    </div>
  );
}

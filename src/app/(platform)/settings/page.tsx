'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default function SettingsPage() {
  const { state, updateState } = useNexoraState();
  const org = state.orgs.find((o) => o.id === state.activeOrgId) || state.orgs[0];
  const [msg, setMsg] = useState('');

  function saveOrgSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('name') || org.name).trim();
    const country = (String(fd.get('country') || org.country) as 'EG' | 'AE');
    const taxId = String(fd.get('taxId') || '').trim();
    const baseCurrency = String(fd.get('baseCurrency') || org.baseCurrency).toUpperCase();
    const fiscalYearStart = String(fd.get('fiscalYearStart') || '01-01');

    const taxRegex = country === 'AE' ? /^\d{15}$/ : /^\d{9}$/;
    if (taxId && !taxRegex.test(taxId)) {
      return setMsg(`⛔ الرقم الضريبي غير صالح (${country === 'AE' ? '15 رقماً للإمارات' : '9 أرقام لمصر'})`);
    }

    updateState((prev) => ({
      ...prev,
      orgs: prev.orgs.map((o) => (o.id === prev.activeOrgId ? { ...o, name, country, taxId, baseCurrency, fiscalYearStart } : o)),
    }));
    setMsg('✓ تم حفظ إعدادات المنشأة');
  }

  async function exportBackup() {
    const payload = JSON.stringify({ version: '1.0', orgId: state.activeOrgId, state });
    const checksum = await sha256Hex(payload);
    const full = JSON.stringify({ checksum, payload }, null, 2);
    const blob = new Blob([full], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexora-backup-${state.activeOrgId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg(`✓ تم تصدير النسخة الاحتياطية (SHA-256: ${checksum.slice(0, 12)}...)`);
  }

  function importBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}')) as { checksum?: string; payload?: string };
        if (!parsed.checksum || !parsed.payload) return setMsg('⛔ ملف النسخة الاحتياطية غير صالح');
        const check = await sha256Hex(parsed.payload);
        if (check !== parsed.checksum) return setMsg('⛔ فشل التحقق من بصمة SHA-256 — الملف تالف أو معدّل');
        const inner = JSON.parse(parsed.payload) as { state?: typeof state };
        if (!inner.state) return setMsg('⛔ بنية البيانات غير متوافقة');
        updateState(() => inner.state!);
        setMsg('✓ تم استعادة النسخة الاحتياطية بنجاح بعد التحقق من SHA-256');
      } catch {
        setMsg('⛔ تعذر قراءة ملف النسخة الاحتياطية');
      }
    };
    reader.readAsText(file);
  }

  function resetSandbox() {
    localStorage.removeItem('nexora_platform_sandbox_v1');
    window.location.reload();
  }

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">⚙️ إعدادات المنشأة والنسخ الاحتياطي</h1>
      {msg && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 font-bold">{msg}</div>}

      <form onSubmit={saveOrgSettings} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className="block text-slate-400 mb-1">اسم المنشأة</label><input name="name" defaultValue={org.name} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700" /></div>
        <div><label className="block text-slate-400 mb-1">الدولة (التوطين الضريبي)</label><select name="country" defaultValue={org.country} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700"><option value="EG">مصر (EG — VAT 14%)</option><option value="AE">الإمارات (AE — VAT 5%)</option></select></div>
        <div><label className="block text-slate-400 mb-1">الرقم الضريبي</label><input name="taxId" defaultValue={org.taxId || ''} placeholder="9 أرقام (مصر) أو 15 (الإمارات)" className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" /></div>
        <div><label className="block text-slate-400 mb-1">العملة الأساسية</label><input name="baseCurrency" defaultValue={org.baseCurrency} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" /></div>
        <div><label className="block text-slate-400 mb-1">بداية السنة المالية</label><input name="fiscalYearStart" defaultValue={org.fiscalYearStart || '01-01'} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" /></div>
        <div className="flex items-end"><button type="submit" className="w-full py-2 rounded-xl bg-emerald-600 text-white font-bold">حفظ الإعدادات</button></div>
      </form>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm">💾 النسخ الاحتياطي والاستعادة (JSON + SHA-256)</div>
        <div className="flex flex-wrap gap-3 items-center">
          <button onClick={exportBackup} className="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold">📥 تصدير نسخة احتياطية</button>
          <label className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold cursor-pointer">
            📤 استيراد نسخة احتياطية
            <input type="file" accept=".json" onChange={importBackup} className="hidden" />
          </label>
          <button onClick={resetSandbox} className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold">🔄 إعادة ضبط بيانات العرض</button>
        </div>
      </div>
    </div>
  );
}

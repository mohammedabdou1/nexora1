'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { computeClosingProgress, useNexoraState } from '@/lib/sandbox-store';

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    try {
      if (localStorage.getItem('nexora_sidebar_collapsed') === '1') setCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('nexora_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }
  const [cmdQuery, setCmdQuery] = useState('');
  const { state, updateState } = useNexoraState();
  const chatMessages = (state.teamChat || []).filter((m) => m.orgId === state.activeOrgId);

  function sendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    updateState((prev) => ({
      ...prev,
      teamChat: [...(prev.teamChat || []), { id: 'CHT-' + Date.now(), orgId: prev.activeOrgId, sender: 'أحمد محمود', text: chatInput.trim(), at: 'الآن' }],
    }));
    setChatInput('');
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === 'Escape') setCmdOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const draftsCount = state.journalEntries.filter((j) => j.orgId === state.activeOrgId && j.status === 'Draft').length;
  const openInvCount = state.invoices.filter((i) => i.orgId === state.activeOrgId && i.status !== 'Paid').length;
  const pendingCheques = (state.cheques || []).filter((c) => c.orgId === state.activeOrgId && c.status === 'Pending').length;
  const closingPct = computeClosingProgress(state);

  const GROUPS = [
    {
      title: 'المحاسبة والتقارير',
      items: [
        { href: '/admin', label: '🛡️ لوحة الإدارة الشاملة' },
        { href: '/', label: '📊 لوحة القيادة' },
        { href: '/accounting', label: '📒 المحاسبة والقيود', badge: draftsCount },
        { href: '/find-recode', label: '🔎 البحث وإعادة الترميز' },
        { href: '/year-end', label: '🔒 إقفال السنة المالية' },
        { href: '/reports', label: '⚖️ ميزان المراجعة والقوائم' },
        { href: '/startup-metrics', label: '🚀 مؤشرات الشركات الناشئة' },
        { href: '/consolidation', label: '🌐 التوحيد المالي للمجموعة' },
        { href: '/equity-investors', label: '💼 مالية المالك والشركاء' },
        { href: '/simulation', label: '🧪 وضع المحاكاة الآمن' },
        { href: '/ifrs', label: '📘 معايير IFRS الدولية' },
        { href: '/report-builder', label: '📐 منشئ التقارير المخصصة' },
        { href: '/copilot', label: '🤖 المساعد الذكي Copilot' },
        { href: '/tools', label: '🧮 الحاسبات والأدوات السريعة' },
        { href: '/notifications', label: '🔔 مركز الإشعارات' },
      ],
    },
    {
      title: 'المبيعات والمشتريات والعملاء',
      items: [
        { href: '/invoices', label: '🧾 المبيعات والتحصيل', badge: openInvCount },
        { href: '/sales-crm', label: '📈 المبيعات المتقدمة والائتمان' },
        { href: '/crm', label: '👥 العملاء وأعمار الديون' },
        { href: '/purchases', label: '🛒 المشتريات والمطابقة' },
        { href: '/contracts', label: '📄 العقود والإيرادات المؤجلة' },
        { href: '/proposals', label: '✍️ العروض والتعاقد الذكي' },
        { href: '/documents', label: '📂 تجميع المستندات المؤتمت' },
        { href: '/files', label: '📁 مركز الملفات والمرفقات' },
        { href: '/inbox', label: '📥 صندوق الفرز المشترك' },
      ],
    },
    {
      title: 'الخزينة والشيكات والعملات',
      items: [
        { href: '/banking', label: '🏦 البنوك والتسوية' },
        { href: '/treasury', label: '💰 الخزينة والتدفقات النقدية' },
        { href: '/cheques', label: '💳 الشيكات وأوراق القبض', badge: pendingCheques },
        { href: '/currencies', label: '💱 العملات وإعادة التقييم' },
      ],
    },
    {
      title: 'المخزون والأصول والرواتب',
      items: [
        { href: '/operations', label: '🏭 المخزون FIFO' },
        { href: '/manufacturing', label: '⚙️ التكاليف الصناعية BOM' },
        { href: '/projects', label: '🏗️ المشاريع والمستخلصات' },
        { href: '/erp-verticals', label: '🧩 قطاعات ERP المتخصصة' },
        { href: '/assets', label: '🏢 الأصول الثابتة' },
        { href: '/payroll', label: '👥 الرواتب والتأمينات' },
      ],
    },
    {
      title: 'الضرائب والموازنات والحوكمة',
      items: [
        { href: '/tax', label: '🏛️ الضرائب (VAT & نموذج 41)' },
        { href: '/customs-tax', label: '🚢 الجمارك والضرائب المتقدمة' },
        { href: '/gov-public', label: '🏛️ القطاع العام والحكومي' },
        { href: '/tax-simulator', label: '🎯 محاكي الفحص والتسعير' },
        { href: '/esg-zakat', label: '🌿 الزكاة والاستدامة ESG' },
        { href: '/budgets', label: '📊 الموازنات التقديرية' },
        { href: '/rules-engine', label: '⚙️ محرك القواعد الضريبية' },
        { href: '/practice', label: '🏢 إدارة الممارسة للمكاتب' },
        { href: '/forensic-audit', label: '🕵️ التدقيق المالي الجنائي' },
        { href: '/auditor-portal', label: '🔎 بوابة المراجع الخارجي' },
        { href: '/integrations', label: '🔌 التكاملات والفوترة' },
        { href: '/calendar', label: '📅 التقويم الضريبي' },
        { href: '/academy', label: '🎓 أكاديمية Nexora' },
        { href: '/audit', label: '🛡️ سجل التدقيق والحالة' },
        { href: '/subscription', label: '💎 باقة الاشتراك SaaS' },
        { href: '/branches', label: '🏢 الفروع ونقاط البيع' },
        { href: '/team', label: '👥 فريق العمل والصلاحيات' },
        { href: '/privacy', label: '🔐 الخصوصية وحماية البيانات' },
        { href: '/support', label: '🎧 الدعم الفني والتذاكر' },
        { href: '/settings', label: '⚙️ الإعدادات والنسخ الاحتياطي' },
      ],
    },
  ];

  const allRoutes = GROUPS.flatMap((g) => g.items);
  const cmdMatches = allRoutes.filter((r) => r.label.includes(cmdQuery.trim()) || r.href.includes(cmdQuery.trim()));

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <header className="no-print md:hidden flex items-center justify-between px-4 py-3 bg-white dark:bg-navy-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30">
        <button onClick={() => setDrawerOpen(true)} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-950 font-bold text-xs">☰ القائمة</button>
        <span className="text-lg font-extrabold text-nexora-emerald">Nexora ERP</span>
        <div className="flex gap-1">
          <button onClick={() => setCmdOpen(true)} className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-navy-950 text-xs font-bold">⌘K</button>
          <button onClick={toggleTheme} className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-navy-950 text-xs font-bold">{dark ? '☀️' : '🌙'}</button>
        </div>
      </header>

      {drawerOpen && <div onClick={() => setDrawerOpen(false)} className="fixed inset-0 bg-black/50 z-40 md:hidden" />}

      {cmdOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-start justify-center pt-20 p-4" onClick={() => setCmdOpen(false)}>
          <div className="w-full max-w-md bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <input
              autoFocus
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder="ابحث عن صفحة أو وحدة... (Ctrl+K)"
              className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 text-xs"
            />
            <div className="max-h-64 overflow-y-auto space-y-1 text-xs">
              {cmdMatches.map((r) => (
                <button
                  key={r.href}
                  onClick={() => {
                    setCmdOpen(false);
                    setCmdQuery('');
                    router.push(r.href);
                  }}
                  className="w-full text-right px-3 py-2 rounded-xl hover:bg-emerald-500/10 font-bold block"
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <aside className={`no-print relative fixed md:static inset-y-0 right-0 z-50 ${presentationMode ? 'hidden' : ''} ${collapsed ? 'md:w-20' : 'md:w-72'} w-72 shrink-0 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between overflow-y-auto transition-all duration-300 ${drawerOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}`}>
        <button
          onClick={toggleCollapsed}
          title={collapsed ? 'توسيع القائمة' : 'طي القائمة'}
          className="hidden md:flex items-center justify-center absolute -left-3 top-6 w-6 h-6 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-md text-xs font-bold z-10"
        >
          <span className={`inline-block transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`}>❯</span>
        </button>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xl font-extrabold text-blue-600">{collapsed ? 'N' : 'Nexora ERP'}</span>
            {!collapsed && (
              <div className="flex items-center gap-1">
                <button onClick={() => setCmdOpen(true)} className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-navy-950 text-[10px] font-mono font-bold" title="بحث سريع Ctrl+K">Ctrl+K</button>
                <Link href="/notifications" className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-navy-950 text-xs font-bold" title="الإشعارات">🔔</Link>
                <button onClick={toggleTheme} className="hidden md:inline-block px-2 py-1 rounded-lg bg-slate-100 dark:bg-navy-950 text-xs font-bold">{dark ? '☀️' : '🌙'}</button>
              </div>
            )}
          </div>

          <select
            value={state.activeOrgId}
            onChange={(e) => updateState((prev) => ({ ...prev, activeOrgId: e.target.value }))}
            className="w-full rounded-xl px-2.5 py-1.5 bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-[11px] font-bold"
          >
            {state.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>

          <div className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-[10px] font-bold flex justify-between">
            <span>تقدم الإقفال الشهري</span>
            <span className="font-mono text-emerald-500">{closingPct}%</span>
          </div>

          <nav className="space-y-3 text-xs">
            {GROUPS.map((g) => (
              <details key={g.title} open className="group">
                <summary className="cursor-pointer text-[10px] font-extrabold text-slate-400 mb-1 select-none">{g.title}</summary>
                <div className="space-y-0.5">
                  {g.items.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={item.label}
                        onClick={() => setDrawerOpen(false)}
                        className={`flex items-center justify-between px-3 py-1.5 rounded-xl font-bold ${active ? 'bg-blue-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                      >
                        <span className="truncate">{collapsed ? item.label.split(' ')[0] : item.label}</span>
                        {!collapsed && item.badge ? <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-500 text-[10px] font-mono">{item.badge}</span> : null}
                      </Link>
                    );
                  })}
                </div>
              </details>
            ))}
          </nav>
        </div>

        <Link href="/login" className="mt-4 block text-center px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 text-xs font-bold text-slate-500">تبديل المنشأة / الخروج</Link>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print hidden md:flex items-center justify-between px-6 py-3 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <button onClick={toggleCollapsed} className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">☰</button>
            <button onClick={() => setCmdOpen(true)} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-500 font-mono">بحث سريع (Ctrl+K)...</button>
          </div>
          <div className="flex items-center gap-2 relative">
            <button onClick={() => { setNotifOpen((v) => !v); setChatOpen(false); }} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">🔔 التنبيهات ({openInvCount + pendingCheques})</button>
            <button onClick={() => { setChatOpen((v) => !v); setNotifOpen(false); }} className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold">💬 شات الفريق</button>
            <button onClick={() => setPresentationMode((v) => !v)} className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${presentationMode ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`} title="وضع العرض الكبير">🖥️ عرض</button>
            <button onClick={() => { document.documentElement.dir = document.documentElement.dir === 'ltr' ? 'rtl' : 'ltr'; }} className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">🌐 RTL/LTR</button>
            <button onClick={toggleTheme} className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">{dark ? '☀️' : '🌙'}</button>

            {notifOpen && (
              <div className="absolute left-0 top-11 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xl z-40 space-y-2 text-xs">
                <div className="font-extrabold">🔔 أحدث التنبيهات</div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">فواتير مفتوحة: {openInvCount}</div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">شيكات مستحقة: {pendingCheques}</div>
                <Link href="/notifications" onClick={() => setNotifOpen(false)} className="block text-center py-1.5 rounded-lg bg-blue-600 text-white font-bold">فتح مركز الإشعارات الكامل</Link>
              </div>
            )}
          </div>
        </header>

        {chatOpen && (
          <div className="no-print fixed left-4 bottom-4 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xl z-50 space-y-3 text-xs">
            <div className="flex justify-between items-center font-extrabold">
              <span>💬 الشات الداخلي للفريق</span>
              <button onClick={() => setChatOpen(false)}>✕</button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-2">
              {chatMessages.map((m) => (
                <div key={m.id} className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800">
                  <div className="font-bold text-blue-600">{m.sender} <span className="text-[10px] text-slate-400">{m.at}</span></div>
                  <div>{m.text}</div>
                </div>
              ))}
            </div>
            <form onSubmit={sendChat} className="flex gap-1">
              <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="اكتب رسالة للفريق..." className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
              <button type="submit" className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold">إرسال</button>
            </form>
          </div>
        )}

        <main className="flex-1 p-4 md:p-8 overflow-x-auto">{children}</main>
      </div>
    </div>
  );
}

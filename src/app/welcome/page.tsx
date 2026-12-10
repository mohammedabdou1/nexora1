'use client';

import Link from 'next/link';
import { useState } from 'react';
import { fmt } from '@/lib/decimal';
import { computeVat14 } from '@/modules/egyptian-tax';

export default function WelcomePage() {
  const [vatInput, setVatInput] = useState('10000');
  const vatRes = computeVat14(vatInput || '0', 'excl');

  const features = [
    { title: 'محاسبة مزدوجة بدقة BigInt', desc: 'صفر أخطاء تقريب عشرية، قيود متوازنة، وفصل مهام صارم (SoD).' },
    { title: 'التوطين المصري والإماراتي', desc: 'ضريبة 14% ونموذج 41 وETA لمصر، وVAT 5% وTRN وVAT 201 للإمارات.' },
    { title: 'معايير IFRS والتدقيق الجنائي', desc: 'عقود الإيجار IFRS 16، مخصصات ECL، وتحليل قانون بنفورد.' },
    { title: 'المساعد الذكي Nexora Copilot', desc: 'تحويل الوصف العربي للعمليات إلى قيود يومية متوازنة بضغطة واحدة.' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between">
      <div>
        <header className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <span className="text-2xl font-extrabold text-blue-600">Nexora ERP</span>
          <div className="flex gap-3 text-xs font-bold">
            <a href="#features" className="px-3 py-2">المميزات</a>
            <a href="#calculator" className="px-3 py-2">حاسبة الضريبة</a>
            <Link href="/login" className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-navy-900">تسجيل الدخول</Link>
            <Link href="/" className="px-4 py-2 rounded-xl bg-blue-600 text-white">ابدأ المعاينة المجانية</Link>
          </div>
        </header>

        <section className="max-w-5xl mx-auto px-6 py-14 text-center space-y-6">
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">
            محاسبة مالية دقيقة بالـ <span className="text-blue-600">BigInt</span> وذكاء اصطناعي متكامل
          </h1>
          <p className="text-slate-500 dark:text-slate-400 max-w-2xl mx-auto text-sm">
            منظومة متكاملة لإدارة القيود، الفواتير، الضرائب المصرية والإماراتية، المخزون FIFO، الأصول، الرواتب، ومعايير IFRS.
          </p>
          <div className="flex flex-wrap justify-center gap-3 text-sm font-bold">
            <Link href="/" className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg">ابدأ المعاينة المجانية فوراً</Link>
            <a href="#features" className="px-6 py-3 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">استكشف المميزات</a>
          </div>
        </section>

        <section id="calculator" className="max-w-xl mx-auto px-6 py-6">
          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
            <div className="font-extrabold text-sm">🧮 حاسبة ضريبة القيمة المضافة المجانية للزوار (14%)</div>
            <label className="block text-slate-400">المبلغ الصافي (ج.م)</label>
            <input type="number" value={vatInput} onChange={(e) => setVatInput(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono" />
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono flex justify-between">
              <span>الضريبة: <strong className="text-amber-500">{fmt(vatRes.vat)}</strong></span>
              <span>الإجمالي: <strong className="text-emerald-500">{fmt(vatRes.total)} ج.م</strong></span>
            </div>
          </div>
        </section>

        <section id="features" className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {features.map((f, i) => (
            <div key={i} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
              <div className="font-extrabold text-sm text-nexora-emerald">{f.title}</div>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </section>
      </div>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 px-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Nexora SaaS ERP — جميع الحقوق محفوظة · متوافق مع المعايير المصرية والإماراتية وIFRS.
      </footer>
    </div>
  );
}

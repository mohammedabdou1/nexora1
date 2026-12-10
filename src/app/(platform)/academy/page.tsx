'use client';

export default function AcademyPage() {
  const lessons = [
    {
      title: '1. دورة القيد المزدوج وفصل المهام (SoD)',
      body: 'كل قيد يومية يجب أن يتوازن فيه المدين والدائن بدقة BigInt. يُمنع تعديل أو حذف القيود المرحّلة، ويتم التصحيح عبر قيد عكسي (Reversal) فقط.',
      example: 'من حـ/ العملاء (1104) 11,400 — إلى حـ/ الإيرادات (4101) 10,000 + حـ/ VAT مخرجات (2105) 1,400',
    },
    {
      title: '2. معيار IFRS 16 لعقود الإيجار',
      body: 'يتم إثبات أصل حق الانتفاع (1205) مقابل التزام عقد الإيجار (2203) بالقيمة الحالية، ثم إطفاء الأصل شهرياً واحتساب مصروف الفائدة.',
      example: 'من حـ/ مصروف الإطفاء والفائدة (5201) — إلى حـ/ حق الانتفاع (1205) والتزام الإيجار (2203)',
    },
    {
      title: '3. الضرائب المصرية (VAT 14% ونموذج 41) مقابل الإماراتية (VAT 5%)',
      body: 'في مصر تُطبق نسبة 14% ونموذج 41 (1%، 3%، 5%)، بينما في الإمارات تُطبق نسبة 5% وإقرار VAT 201 مع الرقم الضريبي TRN من 15 رقماً.',
      example: 'مورد توريدات 50,000 ج.م ← استقطاع 1% (500 ج.م لحساب 2106) وصافي للمورد 49,500 ج.م',
    },
  ];

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">🎓 أكاديمية Nexora ودليل المعرفة المحاسبي</h1>
      <div className="space-y-4">
        {lessons.map((l, i) => (
          <div key={i} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
            <div className="font-extrabold text-sm text-nexora-emerald">{l.title}</div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{l.body}</p>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 font-mono text-[11px] text-sky-500">{l.example}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const EGYPTIAN_COA = [
  { code: '1101', nameAr: 'البنك الأهلي المصري — جاري (EGP)', type: 'Asset', normal: 'Debit', currency: 'EGP', opening: '650000.0000' },
  { code: '1102', nameAr: 'بنك CIB — حساب دولاري (USD)', type: 'Asset', normal: 'Debit', currency: 'USD', opening: '250000.0000' },
  { code: '1110', nameAr: 'الخزينة الرئيسية والعهد النثرية', type: 'Asset', normal: 'Debit', currency: 'EGP', opening: '50000.0000' },
  { code: '1104', nameAr: 'العملاء والذمم المدينة', type: 'Asset', normal: 'Debit', currency: 'EGP', opening: '0.0000' },
  { code: '1108', nameAr: 'ضريبة القيمة المضافة — مدخلات قابلة للخصم', type: 'Asset', normal: 'Debit', currency: 'EGP', opening: '0.0000' },
  { code: '1120', nameAr: 'المخزون السلعي بالتكلفة', type: 'Asset', normal: 'Debit', currency: 'EGP', opening: '150000.0000' },
  { code: '1201', nameAr: 'الأصول الثابتة — أجهزة وخوادم ومعدات', type: 'Asset', normal: 'Debit', currency: 'EGP', opening: '300000.0000' },
  { code: '1202', nameAr: 'مجمع إهلاك الأصول الثابتة', type: 'Asset', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '2101', nameAr: 'الموردون والذمم الدائنة', type: 'Liability', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '2105', nameAr: 'ضريبة القيمة المضافة — مخرجات', type: 'Liability', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '2106', nameAr: 'ضريبة الخصم والتحصيل (نموذج 41)', type: 'Liability', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '2107', nameAr: 'ضريبة كسب العمل المستحقة', type: 'Liability', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '2108', nameAr: 'هيئة التأمينات الاجتماعية المستحقة', type: 'Liability', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '2109', nameAr: 'رواتب وأجور مستحقة الصرف', type: 'Liability', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '3101', nameAr: 'رأس المال المدفوع', type: 'Equity', normal: 'Credit', currency: 'EGP', opening: '1200000.0000' },
  { code: '3201', nameAr: 'الأرباح المحتجزة / المرحلة', type: 'Equity', normal: 'Credit', currency: 'EGP', opening: '200000.0000' },
  { code: '4101', nameAr: 'إيرادات النشاط الخاضعة للضريبة 14%', type: 'Revenue', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '4102', nameAr: 'إيرادات تصدير خدمات (سعر صفر 0%)', type: 'Revenue', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '4103', nameAr: 'إيرادات معفاة من ضريبة القيمة المضافة', type: 'Revenue', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '4202', nameAr: 'أرباح فروق تقييم العملة', type: 'Revenue', normal: 'Credit', currency: 'EGP', opening: '0.0000' },
  { code: '5101', nameAr: 'تكلفة البضاعة والخدمات المباعة', type: 'Expense', normal: 'Debit', currency: 'EGP', opening: '0.0000' },
  { code: '5201', nameAr: 'مصروفات وعمولات بنكية وإدارية', type: 'Expense', normal: 'Debit', currency: 'EGP', opening: '0.0000' },
  { code: '5202', nameAr: 'مصروفات الرواتب والأجور والتأمينات', type: 'Expense', normal: 'Debit', currency: 'EGP', opening: '0.0000' },
  { code: '5203', nameAr: 'مصروف إهلاك الأصول الثابتة', type: 'Expense', normal: 'Debit', currency: 'EGP', opening: '0.0000' },
  { code: '5207', nameAr: 'خسائر فروق تقييم العملة', type: 'Expense', normal: 'Debit', currency: 'EGP', opening: '0.0000' },
];

async function main() {
  const org = await prisma.organization.upsert({
    where: { code: 'ORG-NEXORA-EG' },
    update: {},
    create: {
      code: 'ORG-NEXORA-EG',
      name: 'شركة نيكسورا للحلول المتكاملة (مصر)',
      baseCurrency: 'EGP',
      selectedPeriod: '2026-12',
      periodClosed: false,
    },
  });

  for (const acc of EGYPTIAN_COA) {
    await prisma.account.upsert({
      where: { orgId_code: { orgId: org.id, code: acc.code } },
      update: {},
      create: { orgId: org.id, ...acc },
    });
  }

  console.log('Seeded Nexora Egyptian COA for:', org.code);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

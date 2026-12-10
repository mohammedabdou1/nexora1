# Nexora SaaS ERP (Next.js App Router + TypeScript + Prisma + PostgreSQL)

نظام تخطيط موارد المؤسسات والمحاسبة المالية (متوافق مع المعايير المصرية: ضريبة القيمة المضافة 14%، نموذج 41 للخصم والتحصيل، ودليل الحسابات المصري).

## المتطلبات
- Node.js 20+
- PostgreSQL 15+

## خطوات التشغيل وربط قاعدة البيانات
1. انسخ ملف البيئة:
   ```bash
   cp .env.example .env
   ```
2. حدّث `DATABASE_URL` في `.env` ببيانات اتصال PostgreSQL.
3. ثبّت الحزم وولّد عميل Prisma:
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npm run prisma:seed
   ```
4. شغّل خادم التطوير:
   ```bash
   npm run dev
   ```
5. شغّل الاختبارات:
   ```bash
   npm test
   ```

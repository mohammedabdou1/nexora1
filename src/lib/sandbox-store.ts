'use client';

import { useEffect, useState } from 'react';
import { decimalAdd, decimalSub, round2, toScaledBigInt, fromScaledBigInt } from './decimal';

export interface Account {
  code: string;
  nameAr: string;
  type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
  normal: 'Debit' | 'Credit';
  currency: string;
  active: boolean;
  opening: number;
}

export interface JournalLine {
  accountCode: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  orgId: string;
  date: string;
  period: string;
  description: string;
  reference: string;
  status: 'Draft' | 'Posted' | 'Reversed';
  createdBy: string;
  approvedBy: string | null;
  lines: JournalLine[];
}

export interface Invoice {
  id: string;
  orgId: string;
  partyName: string;
  currency: string;
  exchangeRate: number;
  netAmount: number;
  vatAmount: number;
  totalAmount: number;
  paidAmount: number;
  status: 'Open' | 'Partial' | 'Paid';
}

export interface WhtTx {
  id: string;
  orgId: string;
  period: string;
  date: string;
  supplierName: string;
  supplierTaxId: string;
  rate: 1 | 3 | 5;
  netAmount: number;
  whtAmount: number;
  payableToSupplier: number;
  journalId: string | null;
}

export interface BankStmtLine {
  id: string;
  orgId: string;
  date: string;
  desc: string;
  amount: number;
  currency: string;
  status: 'Pending' | 'Matched';
  matchedRef: string;
}

export interface InventoryItem {
  sku: string;
  orgId: string;
  nameAr: string;
  reorderLevel: number;
  stockByWarehouse: Record<string, number>;
  unitCost: number;
}

export interface AuditEntry {
  id: string;
  orgId: string;
  at: string;
  action: string;
  detail: string;
  actor: string;
}

export interface Cheque {
  id: string;
  orgId: string;
  direction: 'in' | 'out';
  chequeNo: string;
  bankName: string;
  partyName: string;
  dueDate: string;
  amount: number;
  currency: string;
  status: 'Pending' | 'Collected' | 'Bounced' | 'Paid';
}

export interface NexoraState {
  activeOrgId: string;
  orgs: Array<{ id: string; name: string; country: 'EG' | 'AE'; taxId?: string; fiscalYearStart?: string; baseCurrency: string; selectedPeriod: string; periodClosed: boolean }>;
  accounts: Account[];
  journalEntries: JournalEntry[];
  invoices: Invoice[];
  whtTransactions: WhtTx[];
  bankLines: BankStmtLine[];
  inventory: InventoryItem[];
  auditLogs: AuditEntry[];
  customers: Array<{ id: string; orgId: string; nameAr: string; taxId: string; creditLimit: number; paymentTermsDays: number; balance: number }>;
  suppliers: Array<{ id: string; orgId: string; nameAr: string; taxId: string; whtRate: 1 | 3 | 5; balance: number }>;
  purchaseOrders: Array<{ id: string; orgId: string; supplierId: string; supplierName: string; qty: number; unitPrice: number; grnQty: number; billed: boolean }>;
  fixedAssets: Array<{ id: string; orgId: string; nameAr: string; category: string; cost: number; salvage: number; lifeMonths: number; accumulatedDep: number; lastDepPeriod: string }>;
  employees: Array<{ id: string; orgId: string; nameAr: string; title: string; basicSalary: number; allowances: number; insurableWage: number; lastPayrollPeriod: string }>;
  exchangeRates: Array<{ id: string; orgId: string; currency: string; rate: number; date: string; source: string }>;
  budgets: Array<{ id: string; orgId: string; costCenter: string; period: string; allocated: number }>;
  cheques: Cheque[];
  practiceTasks: Array<{ id: string; orgId: string; title: string; assignee: string; dueDate: string; done: boolean }>;
  accountingRules: Array<{ id: string; orgId: string; name: string; conditionField: string; threshold: number; actionLabel: string; active: boolean }>;
  reportTemplates: Array<{ id: string; orgId: string; name: string; scope: string; comparePrev: boolean; compareBudget: boolean }>;
  contracts: Array<{ id: string; orgId: string; partyName: string; totalValue: number; months: number; recognizedMonths: number; lastRecognizedPeriod: string; endDate: string }>;
  ifrsLeases: Array<{ id: string; orgId: string; title: string; monthlyRent: number; months: number; discountRatePct: number; rouAsset: number; leaseLiability: number }>;
  treasuryFacilities: Array<{ id: string; orgId: string; type: 'Overdraft' | 'Loan' | 'LG' | 'LC'; bankName: string; limitAmount: number; usedAmount: number; expiryDate: string }>;
  boms: Array<{ id: string; orgId: string; productName: string; rawMaterialCost: number; laborCost: number }>;
  productionOrders: Array<{ id: string; orgId: string; bomId: string; productName: string; qty: number; totalCost: number; status: 'Open' | 'WIP' | 'Completed' }>;
  projects: Array<{ id: string; orgId: string; name: string; clientName: string; contractValue: number; budget: number; actualCost: number; billedAmount: number; retentionPct: 5 | 10; dueDate: string }>;
  subscriptionPlan: 'Starter' | 'Pro' | 'Enterprise';
  branches: Array<{ id: string; orgId: string; name: string; type: 'HQ' | 'Sales' | 'Factory' | 'Warehouse'; costCenter: string; cashAccount: string; revenue: number; expense: number }>;
  teamMembers: Array<{ id: string; orgId: string; name: string; email: string; role: 'Owner' | 'CFO' | 'Accountant' | 'Auditor' | 'Data Entry' }>;
  emails: Array<{ id: string; orgId: string; from: string; subject: string; body: string; assignee: string; notes: string[]; convertedTaskId?: string }>;
  proposals: Array<{ id: string; orgId: string; clientName: string; tier: 'أساسية' | 'متقدمة' | 'شاملة'; amount: number; status: 'Sent' | 'Signed' }>;
  installments: Array<{ id: string; orgId: string; invoiceId: string; partyName: string; dueDate: string; amount: number; status: 'Pending' | 'Paid' }>;
  teamChat: Array<{ id: string; orgId: string; sender: string; text: string; at: string }>;
}

export const EGYPTIAN_BANKS = [
  'البنك الأهلي المصري (NBE)',
  'بنك مصر (Banque Misr)',
  'البنك التجاري الدولي (CIB)',
  'بنك قطر الوطني الأهلي (QNB)',
  'بنك القاهرة (Banque du Caire)',
  'بنك الإسكندرية (AlexBank)',
  'البنك العربي الأفريقي الدولي (AAIB)',
  'بنك فيصل الإسلامي',
  'مصرف أبوظبي الإسلامي مصر (ADIB Egypt)',
  'بنك قناة السويس',
  'بنك التعمير والإسكان',
  'بنك البركة مصر',
  'HSBC مصر',
  'بنك سايب (saib)',
  'المصرف المتحد',
  'بنك كريدي أجريكول مصر',
  'بنك الإمارات دبي الوطني مصر',
  'بنك الكويت الوطني مصر (NBK)',
  'البنك المصري لتنمية الصادرات (EBank)',
  'بنك المؤسسة العربية المصرفية (ABC)',
  'بنك أبوظبي الأول - مصر (FABMISR)',
  'بنك المشرق - مصر (Mashreq Egypt)',
  'إنستاباي (InstaPay)',
  'فودافون كاش (Vodafone Cash)',
  'فوري (Fawry)',
];

const DEFAULT_STATE: NexoraState = {
  activeOrgId: 'ORG-NEXORA-EG',
  orgs: [
    { id: 'ORG-NEXORA-EG', name: 'شركة نيكسورا للحلول المتكاملة (مصر)', country: 'EG', baseCurrency: 'EGP', selectedPeriod: '2026-12', periodClosed: false },
    { id: 'ORG-DELTA-MENA', name: 'مجموعة دلتا للتجارة (الإمارات)', country: 'AE', baseCurrency: 'AED', selectedPeriod: '2026-12', periodClosed: false },
  ],
  accounts: [
    { code: '1101', nameAr: 'البنك الأهلي المصري — جاري (EGP)', type: 'Asset', normal: 'Debit', currency: 'EGP', active: true, opening: 650000 },
    { code: '1102', nameAr: 'بنك CIB — حساب دولاري (USD)', type: 'Asset', normal: 'Debit', currency: 'USD', active: true, opening: 250000 },
    { code: '1104', nameAr: 'العملاء والذمم المدينة', type: 'Asset', normal: 'Debit', currency: 'EGP', active: true, opening: 0 },
    { code: '1105', nameAr: 'أوراق القبض (شيكات تحت التحصيل)', type: 'Asset', normal: 'Debit', currency: 'EGP', active: true, opening: 0 },
    { code: '1108', nameAr: 'ضريبة القيمة المضافة — مدخلات', type: 'Asset', normal: 'Debit', currency: 'EGP', active: true, opening: 0 },
    { code: '1110', nameAr: 'الخزينة الرئيسية والعهد النثرية', type: 'Asset', normal: 'Debit', currency: 'EGP', active: true, opening: 50000 },
    { code: '1120', nameAr: 'المخزون السلعي بالتكلفة', type: 'Asset', normal: 'Debit', currency: 'EGP', active: true, opening: 150000 },
    { code: '1125', nameAr: 'إنتاج تحت التشغيل (WIP)', type: 'Asset', normal: 'Debit', currency: 'EGP', active: true, opening: 0 },
    { code: '1201', nameAr: 'الأصول الثابتة والمعدات', type: 'Asset', normal: 'Debit', currency: 'EGP', active: true, opening: 300000 },
    { code: '1205', nameAr: 'حق الانتفاع بأصول مستأجرة (IFRS 16)', type: 'Asset', normal: 'Debit', currency: 'EGP', active: true, opening: 0 },
    { code: '2203', nameAr: 'التزامات عقود الإيجار (IFRS 16)', type: 'Liability', normal: 'Credit', currency: 'EGP', active: true, opening: 0 },
    { code: '2101', nameAr: 'الموردون والذمم الدائنة', type: 'Liability', normal: 'Credit', currency: 'EGP', active: true, opening: 0 },
    { code: '2102', nameAr: 'أوراق الدفع (شيكات صادرة)', type: 'Liability', normal: 'Credit', currency: 'EGP', active: true, opening: 0 },
    { code: '2105', nameAr: 'ضريبة القيمة المضافة — مخرجات', type: 'Liability', normal: 'Credit', currency: 'EGP', active: true, opening: 0 },
    { code: '2106', nameAr: 'ضريبة الخصم والتحصيل (نموذج 41)', type: 'Liability', normal: 'Credit', currency: 'EGP', active: true, opening: 0 },
    { code: '2110', nameAr: 'إيرادات مؤجلة (عقود واشتراكات)', type: 'Liability', normal: 'Credit', currency: 'EGP', active: true, opening: 0 },
    { code: '3101', nameAr: 'رأس المال المدفوع', type: 'Equity', normal: 'Credit', currency: 'EGP', active: true, opening: 1200000 },
    { code: '3102', nameAr: 'الأرباح المحتجزة — إقفال سنوي', type: 'Equity', normal: 'Credit', currency: 'EGP', active: true, opening: 0 },
    { code: '3201', nameAr: 'الأرباح المحتجزة', type: 'Equity', normal: 'Credit', currency: 'EGP', active: true, opening: 200000 },
    { code: '4101', nameAr: 'إيرادات النشاط الخاضعة للضريبة 14%', type: 'Revenue', normal: 'Credit', currency: 'EGP', active: true, opening: 0 },
    { code: '5101', nameAr: 'تكلفة البضاعة والخدمات المباعة', type: 'Expense', normal: 'Debit', currency: 'EGP', active: true, opening: 0 },
    { code: '5201', nameAr: 'مصروفات وعمولات بنكية وإدارية', type: 'Expense', normal: 'Debit', currency: 'EGP', active: true, opening: 0 },
  ],
  journalEntries: [
    {
      id: 'JE-2026-001',
      orgId: 'ORG-NEXORA-EG',
      date: '2026-12-01',
      period: '2026-12',
      description: 'فاتورة مبيعات استشارية #INV-1001',
      reference: 'INV-1001',
      status: 'Posted',
      createdBy: 'أحمد محمود',
      approvedBy: 'سارة علي',
      lines: [
        { accountCode: '1104', debit: 114000, credit: 0 },
        { accountCode: '4101', debit: 0, credit: 100000 },
        { accountCode: '2105', debit: 0, credit: 14000 },
      ],
    },
  ],
  invoices: [
    {
      id: 'INV-1001',
      orgId: 'ORG-NEXORA-EG',
      partyName: 'شركة النيل للتطوير',
      currency: 'EGP',
      exchangeRate: 1,
      netAmount: 100000,
      vatAmount: 14000,
      totalAmount: 114000,
      paidAmount: 0,
      status: 'Open',
    },
  ],
  whtTransactions: [],
  bankLines: [
    { id: 'STMT-001', orgId: 'ORG-NEXORA-EG', date: '2026-12-02', desc: 'رسوم كشف حساب بنكي', amount: -250, currency: 'EGP', status: 'Pending', matchedRef: '' },
  ],
  inventory: [
    { sku: 'SRV-01', orgId: 'ORG-NEXORA-EG', nameAr: 'خادم سحابي Enterprise', reorderLevel: 5, stockByWarehouse: { 'مخزن القاهرة الرئيسي': 12, 'مخزن الإسكندرية': 3 }, unitCost: 10000 },
  ],
  auditLogs: [
    { id: 'AUD-1', orgId: 'ORG-NEXORA-EG', at: '2026-12-01 10:00', action: 'تهيئة النظام', detail: 'تشغيل بيئة Nexora SaaS ERP', actor: 'النظام' },
  ],
  customers: [
    { id: 'CUST-1', orgId: 'ORG-NEXORA-EG', nameAr: 'شركة النيل للتطوير', taxId: '123456789', creditLimit: 500000, paymentTermsDays: 30, balance: 114000 },
  ],
  suppliers: [
    { id: 'SUP-1', orgId: 'ORG-NEXORA-EG', nameAr: 'مؤسسة الأهرام للتوريدات', taxId: '987654321', whtRate: 1, balance: 0 },
  ],
  purchaseOrders: [
    { id: 'PO-101', orgId: 'ORG-NEXORA-EG', supplierId: 'SUP-1', supplierName: 'مؤسسة الأهرام للتوريدات', qty: 10, unitPrice: 1000, grnQty: 10, billed: false },
  ],
  fixedAssets: [
    { id: 'AST-1', orgId: 'ORG-NEXORA-EG', nameAr: 'خوادم ومعدات سحابية', category: 'أجهزة ومعدات', cost: 300000, salvage: 12000, lifeMonths: 36, accumulatedDep: 0, lastDepPeriod: '' },
  ],
  employees: [
    { id: 'EMP-1', orgId: 'ORG-NEXORA-EG', nameAr: 'أحمد محمود', title: 'محاسب رئيسي', basicSalary: 15000, allowances: 3000, insurableWage: 12600, lastPayrollPeriod: '' },
  ],
  exchangeRates: [
    { id: 'FX-1', orgId: 'ORG-NEXORA-EG', currency: 'USD', rate: 50.25, date: '2026-12-10', source: 'البنك المركزي المصري' },
    { id: 'FX-2', orgId: 'ORG-DELTA-MENA', currency: 'USD', rate: 3.6725, date: '2026-12-10', source: 'مصرف الإمارات المركزي' },
  ],
  budgets: [
    { id: 'BDG-1', orgId: 'ORG-NEXORA-EG', costCenter: 'الإدارة العامة والمالية', period: '2026-12', allocated: 100000 },
  ],
  cheques: [
    { id: 'CHQ-101', orgId: 'ORG-NEXORA-EG', direction: 'in', chequeNo: '450012', bankName: 'البنك الأهلي المصري', partyName: 'شركة النيل للتطوير', dueDate: '2026-12-15', amount: 50000, currency: 'EGP', status: 'Pending' },
  ],
  practiceTasks: [
    { id: 'TSK-1', orgId: 'ORG-NEXORA-EG', title: 'إقرار VAT 14% ونموذج 41', assignee: 'أحمد محمود', dueDate: '2026-12-15', done: false },
    { id: 'TSK-2', orgId: 'ORG-DELTA-MENA', title: 'إقرار UAE VAT 201', assignee: 'سارة علي', dueDate: '2026-12-28', done: false },
  ],
  accountingRules: [
    { id: 'RUL-1', orgId: 'ORG-NEXORA-EG', name: 'استقطاع 1% نموذج 41 للتوريدات > 300 ج.م', conditionField: 'amount', threshold: 300, actionLabel: 'تطبيق WHT 1%', active: true },
    { id: 'RUL-2', orgId: 'ORG-NEXORA-EG', name: 'مصروف الضيافة/السيارات — VAT غير قابلة للخصم', conditionField: 'category', threshold: 0, actionLabel: 'تحميل VAT على المصروف', active: true },
    { id: 'RUL-3', orgId: 'ORG-NEXORA-EG', name: 'اعتماد CFO للقيود > 50,000', conditionField: 'amount', threshold: 50000, actionLabel: 'فرض اعتماد CFO', active: true },
  ],
  reportTemplates: [
    { id: 'TPL-1', orgId: 'ORG-NEXORA-EG', name: 'تقرير الأداء الشهري للمستثمرين', scope: 'All', comparePrev: true, compareBudget: true },
  ],
  contracts: [
    { id: 'CNT-101', orgId: 'ORG-NEXORA-EG', partyName: 'شركة النيل للتطوير', totalValue: 120000, months: 12, recognizedMonths: 0, lastRecognizedPeriod: '', endDate: '2026-12-25' },
  ],
  ifrsLeases: [
    { id: 'LSE-1', orgId: 'ORG-NEXORA-EG', title: 'إيجار المقر الإداري الرئيسي', monthlyRent: 25000, months: 36, discountRatePct: 12, rouAsset: 752687, leaseLiability: 752687 },
  ],
  treasuryFacilities: [
    { id: 'FAC-1', orgId: 'ORG-NEXORA-EG', type: 'Overdraft', bankName: 'البنك الأهلي المصري', limitAmount: 500000, usedAmount: 75000, expiryDate: '2027-06-30' },
    { id: 'FAC-2', orgId: 'ORG-NEXORA-EG', type: 'LG', bankName: 'بنك CIB', limitAmount: 200000, usedAmount: 200000, expiryDate: '2027-03-15' },
  ],
  boms: [
    { id: 'BOM-1', orgId: 'ORG-NEXORA-EG', productName: 'وحدة تحكم صناعية NX-500', rawMaterialCost: 4500, laborCost: 1500 },
  ],
  productionOrders: [
    { id: 'PRD-101', orgId: 'ORG-NEXORA-EG', bomId: 'BOM-1', productName: 'وحدة تحكم صناعية NX-500', qty: 10, totalCost: 60000, status: 'Open' },
  ],
  projects: [
    { id: 'PRJ-1', orgId: 'ORG-NEXORA-EG', name: 'تجهيز البنية السحابية — المرحلة الأولى', clientName: 'شركة النيل للتطوير', contractValue: 800000, budget: 550000, actualCost: 220000, billedAmount: 400000, retentionPct: 5, dueDate: '2027-03-31' },
  ],
  subscriptionPlan: 'Enterprise',
  branches: [
    { id: 'BR-1', orgId: 'ORG-NEXORA-EG', name: 'الفرع الرئيسي — القاهرة', type: 'HQ', costCenter: 'الإدارة العامة', cashAccount: '1101', revenue: 650000, expense: 210000 },
    { id: 'BR-2', orgId: 'ORG-NEXORA-EG', name: 'فرع المبيعات — الإسكندرية', type: 'Sales', costCenter: 'المبيعات', cashAccount: '1110', revenue: 320000, expense: 140000 },
  ],
  teamMembers: [
    { id: 'USR-1', orgId: 'ORG-NEXORA-EG', name: 'محمد عبده', email: 'owner@nexora.eg', role: 'Owner' },
    { id: 'USR-2', orgId: 'ORG-NEXORA-EG', name: 'سارة علي', email: 'cfo@nexora.eg', role: 'CFO' },
    { id: 'USR-3', orgId: 'ORG-NEXORA-EG', name: 'أحمد محمود', email: 'acc@nexora.eg', role: 'Accountant' },
  ],
  emails: [
    { id: 'EML-1', orgId: 'ORG-NEXORA-EG', from: 'finance@nile-dev.eg', subject: 'مرفق كشف حساب ديسمبر وفواتير المشتريات', body: 'يرجى مراجعة فواتير المشتريات المرفقة وإدراجها في إقرار القيمة المضافة.', assignee: 'أحمد محمود', notes: ['@سارة علي يرجى اعتماد المراجعة الضريبية'] },
  ],
  proposals: [
    { id: 'PRP-1', orgId: 'ORG-NEXORA-EG', clientName: 'شركة النيل للتطوير', tier: 'شاملة', amount: 45000, status: 'Sent' },
  ],
  installments: [
    { id: 'INS-1', orgId: 'ORG-NEXORA-EG', invoiceId: 'INV-1001', partyName: 'شركة النيل للتطوير', dueDate: '2026-12-20', amount: 38000, status: 'Pending' },
  ],
  teamChat: [
    { id: 'CHT-1', orgId: 'ORG-NEXORA-EG', sender: 'سارة علي (CFO)', text: 'يرجى مراجعة قيود التسوية البنكية قبل إقفال الشهر.', at: '10:15' },
  ],
};

export function computeClosingProgress(state: NexoraState): number {
  const org = state.orgs.find((o) => o.id === state.activeOrgId);
  if (!org) return 0;
  if (org.periodClosed) return 100;
  const drafts = state.journalEntries.filter((j) => j.orgId === state.activeOrgId && j.status === 'Draft').length;
  const pendingBank = state.bankLines.filter((b) => b.orgId === state.activeOrgId && b.status !== 'Matched').length;
  let score = 40;
  if (drafts === 0) score += 30;
  if (pendingBank === 0) score += 30;
  return score;
}

const STORAGE_KEY = 'nexora_platform_sandbox_v1';

export function useNexoraState() {
  const [state, setState] = useState<NexoraState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setState(JSON.parse(saved) as NexoraState);
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  function updateState(updater: (prev: NexoraState) => NexoraState) {
    setState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  return { state, updateState, hydrated };
}

export function computeTrialBalance(state: NexoraState) {
  const posted = state.journalEntries.filter((j) => j.orgId === state.activeOrgId && j.status === 'Posted');
  let totalOpenDebit = 0n;
  let totalOpenCredit = 0n;
  let totalCloseDebit = 0n;
  let totalCloseCredit = 0n;

  const rows = state.accounts.map((acc) => {
    const openBal = toScaledBigInt(acc.opening);
    const openDebit = acc.normal === 'Debit' ? openBal : 0n;
    const openCredit = acc.normal === 'Credit' ? openBal : 0n;
    totalOpenDebit = decimalAdd(totalOpenDebit, openDebit);
    totalOpenCredit = decimalAdd(totalOpenCredit, openCredit);

    let periodDebit = 0n;
    let periodCredit = 0n;
    for (const je of posted) {
      for (const l of je.lines) {
        if (l.accountCode === acc.code) {
          periodDebit = decimalAdd(periodDebit, l.debit);
          periodCredit = decimalAdd(periodCredit, l.credit);
        }
      }
    }

    const net = acc.normal === 'Debit'
      ? decimalSub(decimalAdd(openDebit, periodDebit), decimalAdd(openCredit, periodCredit))
      : decimalSub(decimalAdd(openCredit, periodCredit), decimalAdd(openDebit, periodDebit));

    const closeDebit = acc.normal === 'Debit' && net > 0n ? net : acc.normal === 'Credit' && net < 0n ? -net : 0n;
    const closeCredit = acc.normal === 'Credit' && net > 0n ? net : acc.normal === 'Debit' && net < 0n ? -net : 0n;

    totalCloseDebit = decimalAdd(totalCloseDebit, closeDebit);
    totalCloseCredit = decimalAdd(totalCloseCredit, closeCredit);

    return {
      account: acc,
      openDebit: Number(fromScaledBigInt(round2(openDebit), 2)),
      openCredit: Number(fromScaledBigInt(round2(openCredit), 2)),
      periodDebit: Number(fromScaledBigInt(round2(periodDebit), 2)),
      periodCredit: Number(fromScaledBigInt(round2(periodCredit), 2)),
      closeDebit: Number(fromScaledBigInt(round2(closeDebit), 2)),
      closeCredit: Number(fromScaledBigInt(round2(closeCredit), 2)),
      closingBalance: Number(fromScaledBigInt(round2(net), 2)),
    };
  });

  const isBalanced = totalCloseDebit === totalCloseCredit;
  return { rows, isBalanced, totalCloseDebit, totalCloseCredit };
}

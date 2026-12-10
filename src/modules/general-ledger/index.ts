import { decimalAdd, decimalSub, toScaledBigInt } from '@/lib/decimal';

export interface JournalLineInput {
  accountCode: string;
  debit: string | number | bigint;
  credit: string | number | bigint;
}

export interface JournalEntryInput {
  orgId: string;
  date: string;
  period: string;
  description: string;
  reference?: string;
  createdBy: string;
  approvedBy?: string | null;
  lines: JournalLineInput[];
}

export function validateJournalBalance(lines: JournalLineInput[]): {
  balanced: boolean;
  totalDebit: bigint;
  totalCredit: bigint;
  diff: bigint;
} {
  let totalDebit = 0n;
  let totalCredit = 0n;
  for (const line of lines) {
    totalDebit = decimalAdd(totalDebit, line.debit);
    totalCredit = decimalAdd(totalCredit, line.credit);
  }
  const diff = decimalSub(totalDebit, totalCredit);
  return { balanced: diff === 0n && totalDebit > 0n, totalDebit, totalCredit, diff };
}

export function assertCanPostEntry(params: {
  periodClosed: boolean;
  createdBy: string;
  approvedBy?: string | null;
  userRole: string;
  separationOfDuties: boolean;
  lines: JournalLineInput[];
}): { ok: true } | { ok: false; error: string } {
  if (params.periodClosed) {
    return { ok: false, error: 'الفترة المحاسبية مقفلة نهائياً — يُمنع الترحيل أو التعديل' };
  }
  const { balanced } = validateJournalBalance(params.lines);
  if (!balanced) {
    return { ok: false, error: 'القيد غير متوازن: إجمالي المدين يجب أن يساوي إجمالي الدائن' };
  }
  if (
    params.separationOfDuties &&
    params.userRole !== 'owner' &&
    params.approvedBy &&
    params.createdBy === params.approvedBy
  ) {
    return { ok: false, error: 'سياسة فصل المهام (SoD): لا يجوز لمنشئ القيد اعتماده بنفسه' };
  }
  return { ok: true };
}

export function buildReversalLines(lines: JournalLineInput[]): JournalLineInput[] {
  return lines.map((l) => ({
    accountCode: l.accountCode,
    debit: toScaledBigInt(l.credit),
    credit: toScaledBigInt(l.debit),
  }));
}

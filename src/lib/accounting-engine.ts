import { decimalAdd, decimalDiv, decimalMul, decimalSub, round2, toScaledBigInt } from './decimal';

export interface EngineJournalLine {
  accountCode: string;
  debit: string | number | bigint;
  credit: string | number | bigint;
}

export function validateJournalPosting(params: {
  lines: EngineJournalLine[];
  periodStatus: 'OPEN' | 'CLOSED';
  createdById: string;
  currentUserId: string;
  userRole: string;
  maxApprovalAmount: string | number | bigint;
  enforceSoD: boolean;
}): { ok: true; status: 'POSTED' | 'PENDING_REVIEW' } | { ok: false; error: string } {
  if (params.periodStatus === 'CLOSED') {
    return { ok: false, error: 'الفترة المحاسبية مغلقة — يُمنع الترحيل أو التعديل' };
  }
  let totalDebit = 0n;
  let totalCredit = 0n;
  for (const l of params.lines) {
    totalDebit = decimalAdd(totalDebit, l.debit);
    totalCredit = decimalAdd(totalCredit, l.credit);
  }
  if (totalDebit === 0n || totalDebit !== totalCredit) {
    return { ok: false, error: 'القيد غير متوازن: إجمالي المدين يجب أن يساوي إجمالي الدائن بدقة 0.0000' };
  }
  if (params.enforceSoD && params.createdById === params.currentUserId && params.userRole !== 'OWNER') {
    return { ok: false, error: 'سياسة فصل المهام (SoD): لا يجوز لمنشئ القيد اعتماده لنفسه' };
  }
  const maxAllowed = toScaledBigInt(params.maxApprovalAmount);
  if (params.userRole === 'ACCOUNTANT' && totalDebit > maxAllowed) {
    return { ok: true, status: 'PENDING_REVIEW' };
  }
  return { ok: true, status: 'POSTED' };
}

export function createReversalEntry(params: {
  originalId: string;
  lines: EngineJournalLine[];
  reason: string;
  reversalDate: string;
}) {
  return {
    reversedEntryId: params.originalId,
    reversalReason: params.reason,
    entryDate: params.reversalDate,
    status: 'POSTED' as const,
    lines: params.lines.map((l) => ({
      accountCode: l.accountCode,
      debit: toScaledBigInt(l.credit),
      credit: toScaledBigInt(l.debit),
    })),
  };
}

export function calculateTaxesBigInt(params: {
  country: 'EG' | 'AE';
  netAmount: string | number | bigint;
  vatRatePct?: 14 | 10 | 5 | 0;
  whtRatePct?: 0 | 1 | 3 | 5;
}) {
  const net = round2(params.netAmount);
  const vatPct = params.country === 'AE' ? 5 : (params.vatRatePct ?? 14);
  const vatAmount = round2(decimalMul(net, toScaledBigInt(vatPct) / 100n));
  let whtAmount = 0n;
  if (params.country === 'EG' && params.whtRatePct && net > toScaledBigInt('300')) {
    whtAmount = round2(decimalMul(net, toScaledBigInt(params.whtRatePct) / 100n));
  }
  const total = decimalSub(decimalAdd(net, vatAmount), whtAmount);
  return { net, vatAmount, whtAmount, total };
}

export function calculateAssetDepreciation(params: {
  method: 'STRAIGHT_LINE' | 'DECLINING_BALANCE' | 'UNITS_OF_PRODUCTION';
  cost: string | number | bigint;
  salvageValue: string | number | bigint;
  usefulLifeMonths: number;
  bookValue?: string | number | bigint;
  totalEstimatedUnits?: number;
  actualUnitsInMonth?: number;
}): bigint {
  const cost = toScaledBigInt(params.cost);
  const salvage = toScaledBigInt(params.salvageValue);
  if (params.method === 'STRAIGHT_LINE') {
    const depreciable = decimalSub(cost, salvage);
    return depreciable > 0n ? round2(decimalDiv(depreciable, toScaledBigInt(Math.max(1, params.usefulLifeMonths)))) : 0n;
  }
  if (params.method === 'DECLINING_BALANCE') {
    const bv = toScaledBigInt(params.bookValue ?? cost);
    const years = Math.max(1, params.usefulLifeMonths / 12);
    const annual = decimalMul(bv, decimalDiv(toScaledBigInt(2), toScaledBigInt(years)));
    const monthly = round2(decimalDiv(annual, toScaledBigInt(12)));
    const maxDep = decimalSub(bv, salvage);
    return monthly > maxDep ? (maxDep > 0n ? maxDep : 0n) : monthly;
  }
  const totalUnits = Math.max(1, params.totalEstimatedUnits || 1);
  const actualUnits = Math.max(0, params.actualUnitsInMonth || 0);
  const perUnit = decimalDiv(decimalSub(cost, salvage), toScaledBigInt(totalUnits));
  return round2(decimalMul(perUnit, toScaledBigInt(actualUnits)));
}

export function calculateInventoryValuation(params: {
  method: 'WEIGHTED_AVERAGE' | 'FIFO';
  currentQty: number;
  currentTotalValue: string | number | bigint;
  incomingQty: number;
  incomingTotalValue: string | number | bigint;
}) {
  const totalQty = params.currentQty + params.incomingQty;
  const totalVal = decimalAdd(params.currentTotalValue, params.incomingTotalValue);
  const unitCost = totalQty > 0 ? round2(decimalDiv(totalVal, toScaledBigInt(totalQty))) : 0n;
  return { totalQty, totalVal, unitCost };
}

export function computeDualBasisStatements(params: {
  basis: 'ACCRUAL' | 'CASH';
  accrualRevenue: string | number | bigint;
  accrualExpense: string | number | bigint;
  cashCollected: string | number | bigint;
  cashPaid: string | number | bigint;
}) {
  const revenue = params.basis === 'ACCRUAL' ? toScaledBigInt(params.accrualRevenue) : toScaledBigInt(params.cashCollected);
  const expense = params.basis === 'ACCRUAL' ? toScaledBigInt(params.accrualExpense) : toScaledBigInt(params.cashPaid);
  return { revenue, expense, netIncome: decimalSub(revenue, expense) };
}

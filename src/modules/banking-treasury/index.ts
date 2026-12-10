import { decimalAdd, decimalSub, toScaledBigInt } from '@/lib/decimal';

export interface BankLine {
  id: string;
  date: string;
  amount: bigint;
}

export function isWithinMatchWindow(dateA: string, dateB: string, days = 3): boolean {
  const diff = Math.abs(new Date(dateA).getTime() - new Date(dateB).getTime());
  return diff <= days * 86_400_000;
}

export function computeReconciliationDiff(bookTotal: bigint, stmtTotal: bigint): bigint {
  return decimalSub(toScaledBigInt(bookTotal), toScaledBigInt(stmtTotal));
}

export function sumBankLines(lines: BankLine[]): bigint {
  return lines.reduce((sum, l) => decimalAdd(sum, l.amount), 0n);
}

import { decimalAdd, decimalSub, toScaledBigInt } from '@/lib/decimal';

export interface AccountBalanceRow {
  code: string;
  nameAr: string;
  type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
  normal: 'Debit' | 'Credit';
  closingBalance: bigint;
}

export function computeStatementsFromBalances(rows: AccountBalanceRow[]) {
  let totalRevenue = 0n;
  let totalExpense = 0n;
  let totalAssets = 0n;
  let totalLiabilities = 0n;
  let baseEquity = 0n;

  for (const r of rows) {
    const bal = toScaledBigInt(r.closingBalance);
    if (r.type === 'Revenue') totalRevenue = decimalAdd(totalRevenue, bal);
    else if (r.type === 'Expense') totalExpense = decimalAdd(totalExpense, bal);
    else if (r.type === 'Asset') {
      totalAssets = r.normal === 'Credit' ? decimalSub(totalAssets, bal) : decimalAdd(totalAssets, bal);
    } else if (r.type === 'Liability') totalLiabilities = decimalAdd(totalLiabilities, bal);
    else if (r.type === 'Equity') baseEquity = decimalAdd(baseEquity, bal);
  }

  const netProfit = decimalSub(totalRevenue, totalExpense);
  const totalEquityWithCurrentEarnings = decimalAdd(baseEquity, netProfit);
  const bsDiff = decimalSub(totalAssets, decimalAdd(totalLiabilities, totalEquityWithCurrentEarnings));

  return {
    totalRevenue,
    totalExpense,
    netProfit,
    totalAssets,
    totalLiabilities,
    baseEquity,
    totalEquityWithCurrentEarnings,
    bsDiff,
    bsBalanced: bsDiff === 0n,
  };
}

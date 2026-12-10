import { decimalAdd, decimalSub, round2, toScaledBigInt } from '@/lib/decimal';

export function computeVat14(amount: string | number | bigint, priceMode: 'excl' | 'incl'): {
  net: bigint;
  vat: bigint;
  total: bigint;
} {
  const val = round2(amount);
  if (val <= 0n) return { net: 0n, vat: 0n, total: 0n };
  if (priceMode === 'incl') {
    // net = round2(val / 1.14) using BigInt: (val * 100n) / 114n
    const net = round2((val * 100n) / 114n);
    const vat = decimalSub(val, net);
    return { net, vat, total: val };
  }
  const vat = round2((val * 14n) / 100n);
  const total = decimalAdd(val, vat);
  return { net: val, vat, total };
}

export function computeForm41Wht(
  netAmount: string | number | bigint,
  ratePercent: 1 | 3 | 5
): { netAmount: bigint; whtAmount: bigint; payableToSupplier: bigint } {
  const net = round2(netAmount);
  const whtAmount = round2((net * toScaledBigInt(ratePercent)) / 1000000n);
  const payableToSupplier = decimalSub(net, whtAmount);
  return { netAmount: net, whtAmount, payableToSupplier };
}

/**
 * Egyptian Monthly Salary Tax (2024+ brackets preserved from nexora_accounting.html).
 */
export function calculateEgyptianMonthlySalaryTax(monthlyGross: number): number {
  const annual = Math.max(0, monthlyGross * 12 - 20000);
  let tax = 0;
  if (annual <= 40000) tax = 0;
  else if (annual <= 55000) tax = (annual - 40000) * 0.1;
  else if (annual <= 70000) tax = 1500 + (annual - 55000) * 0.15;
  else if (annual <= 200000) tax = 3750 + (annual - 70000) * 0.2;
  else if (annual <= 400000) tax = 29750 + (annual - 200000) * 0.225;
  else tax = 74750 + (annual - 400000) * 0.25;
  return Math.round((tax / 12) * 100) / 100;
}

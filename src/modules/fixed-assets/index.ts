import { decimalSub, round2 } from '@/lib/decimal';

export function computeMonthlyDepreciation(cost: string | number | bigint, months = 36): bigint {
  const c = round2(cost);
  return round2(c / BigInt(months));
}

export function computeNetBookValue(cost: string | number | bigint, accumulatedDep: string | number | bigint): bigint {
  return decimalSub(cost, accumulatedDep);
}

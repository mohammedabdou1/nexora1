import { decimalAdd, round2 } from '@/lib/decimal';

export interface FifoLayer {
  qty: number;
  unitCost: string | number | bigint;
}

export function computeFifoInventoryValue(layers: FifoLayer[]): bigint {
  return layers.reduce((sum, l) => {
    const cost = round2(l.unitCost);
    return decimalAdd(sum, cost * BigInt(l.qty));
  }, 0n);
}

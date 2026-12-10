import { decimalSub } from '@/lib/decimal';
import { computeForm41Wht, computeVat14 } from '@/modules/egyptian-tax';
import type { JournalLineInput } from '@/modules/general-ledger';

export function buildPurchaseBillLines(params: {
  netAmount: string | number | bigint;
  whtRate: 1 | 3 | 5;
}): JournalLineInput[] {
  const { net, vat, total } = computeVat14(params.netAmount, 'excl');
  const { whtAmount } = computeForm41Wht(net, params.whtRate);
  const payable = decimalSub(total, whtAmount);
  return [
    { accountCode: '5201', debit: net, credit: 0n },
    { accountCode: '1108', debit: vat, credit: 0n },
    { accountCode: '2106', debit: 0n, credit: whtAmount },
    { accountCode: '2101', debit: 0n, credit: payable },
  ];
}

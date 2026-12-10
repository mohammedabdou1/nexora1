import { decimalAdd } from '@/lib/decimal';
import { computeVat14 } from '@/modules/egyptian-tax';
import type { JournalLineInput } from '@/modules/general-ledger';

export function buildSalesInvoiceJournalLines(netAmount: string | number | bigint): JournalLineInput[] {
  const { net, vat, total } = computeVat14(netAmount, 'excl');
  return [
    { accountCode: '1104', debit: total, credit: 0n },
    { accountCode: '4101', debit: 0n, credit: net },
    { accountCode: '2105', debit: 0n, credit: vat },
  ];
}

export function sumInvoiceTotals(amounts: Array<string | number | bigint>): bigint {
  return amounts.reduce<bigint>((acc, a) => decimalAdd(acc, a), 0n);
}

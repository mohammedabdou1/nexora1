import { NextResponse } from 'next/server';
import { buildSalesInvoiceJournalLines } from '@/modules/sales';
import { fromScaledBigInt } from '@/lib/decimal';

export async function POST(request: Request) {
  const orgId = request.headers.get('x-org-id');
  if (!orgId) return NextResponse.json({ error: 'Missing orgId' }, { status: 401 });

  const body = (await request.json()) as { netAmount?: string | number };
  const lines = buildSalesInvoiceJournalLines(body.netAmount || 0);
  return NextResponse.json({
    ok: true,
    orgId,
    lines: lines.map((l) => ({
      accountCode: l.accountCode,
      debit: fromScaledBigInt(BigInt(l.debit), 2),
      credit: fromScaledBigInt(BigInt(l.credit), 2),
    })),
  });
}

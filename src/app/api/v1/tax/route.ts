import { NextResponse } from 'next/server';
import { computeForm41Wht, computeVat14 } from '@/modules/egyptian-tax';
import { fromScaledBigInt } from '@/lib/decimal';

export async function POST(request: Request) {
  const orgId = request.headers.get('x-org-id');
  if (!orgId) return NextResponse.json({ error: 'Missing orgId' }, { status: 401 });

  const body = (await request.json()) as {
    type?: 'vat' | 'wht';
    amount?: string | number;
    priceMode?: 'excl' | 'incl';
    rate?: 1 | 3 | 5;
  };

  if (body.type === 'wht') {
    const res = computeForm41Wht(body.amount || 0, body.rate || 1);
    return NextResponse.json({
      ok: true,
      orgId,
      netAmount: fromScaledBigInt(res.netAmount, 2),
      whtAmount: fromScaledBigInt(res.whtAmount, 2),
      payableToSupplier: fromScaledBigInt(res.payableToSupplier, 2),
    });
  }

  const res = computeVat14(body.amount || 0, body.priceMode || 'excl');
  return NextResponse.json({
    ok: true,
    orgId,
    net: fromScaledBigInt(res.net, 2),
    vat: fromScaledBigInt(res.vat, 2),
    total: fromScaledBigInt(res.total, 2),
  });
}

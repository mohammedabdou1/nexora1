import { NextResponse } from 'next/server';
import { computeStatementsFromBalances, type AccountBalanceRow } from '@/modules/financial-reports';
import { fromScaledBigInt } from '@/lib/decimal';

export async function POST(request: Request) {
  const orgId = request.headers.get('x-org-id');
  if (!orgId) return NextResponse.json({ error: 'Missing orgId' }, { status: 401 });

  const body = (await request.json()) as { rows?: AccountBalanceRow[] };
  const fs = computeStatementsFromBalances(body.rows || []);
  return NextResponse.json({
    ok: true,
    orgId,
    netProfit: fromScaledBigInt(fs.netProfit, 2),
    totalAssets: fromScaledBigInt(fs.totalAssets, 2),
    bsBalanced: fs.bsBalanced,
  });
}

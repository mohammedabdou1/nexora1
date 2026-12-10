import { NextResponse } from 'next/server';
import { computeReconciliationDiff } from '@/modules/banking-treasury';
import { fromScaledBigInt, toScaledBigInt } from '@/lib/decimal';

export async function POST(request: Request) {
  const orgId = request.headers.get('x-org-id');
  if (!orgId) return NextResponse.json({ error: 'Missing orgId' }, { status: 401 });

  const body = (await request.json()) as { bookTotal?: string; stmtTotal?: string };
  const diff = computeReconciliationDiff(
    toScaledBigInt(body.bookTotal || 0),
    toScaledBigInt(body.stmtTotal || 0)
  );
  return NextResponse.json({ ok: true, orgId, diff: fromScaledBigInt(diff, 2) });
}

import { NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db-guard';

export async function GET(request: Request) {
  const orgId = request.headers.get('x-org-id');
  if (!orgId) return NextResponse.json({ error: 'Missing orgId' }, { status: 401 });

  return NextResponse.json({
    ok: true,
    orgId,
    mode: isDatabaseConfigured() ? 'postgres' : 'sandbox',
    modules: ['customs-tax', 'sales-crm', 'equity-investors', 'gov-public', 'simulation'],
  });
}

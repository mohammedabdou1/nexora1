import { NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db-guard';

export async function POST(request: Request) {
  const orgId = request.headers.get('x-org-id');
  if (!orgId) return NextResponse.json({ error: 'Missing orgId' }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { name?: string; size?: number };
  return NextResponse.json({
    ok: true,
    orgId,
    mode: isDatabaseConfigured() ? 'postgres' : 'sandbox',
    file: { name: body.name || 'file', size: body.size || 0 },
  });
}

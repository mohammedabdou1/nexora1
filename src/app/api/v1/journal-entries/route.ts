import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isDatabaseConfigured } from '@/lib/db-guard';
import { assertCanPostEntry, type JournalLineInput } from '@/modules/general-ledger';
import { fromScaledBigInt, toScaledBigInt } from '@/lib/decimal';

export async function POST(request: Request) {
  const orgId = request.headers.get('x-org-id');
  const userId = request.headers.get('x-user-id');
  const userRole = request.headers.get('x-user-role');
  if (!orgId || !userId || !userRole) {
    return NextResponse.json({ error: 'Missing session headers' }, { status: 401 });
  }

  const body = (await request.json()) as {
    periodClosed?: boolean;
    approvedBy?: string;
    separationOfDuties?: boolean;
    date?: string;
    period?: string;
    description?: string;
    reference?: string;
    lines?: JournalLineInput[];
  };

  const check = assertCanPostEntry({
    periodClosed: Boolean(body.periodClosed),
    createdBy: userId,
    approvedBy: body.approvedBy || null,
    userRole,
    separationOfDuties: Boolean(body.separationOfDuties),
    lines: body.lines || [],
  });

  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: 'sandbox', orgId, status: 'Posted' });
  }

  const entryNumber = 'JE-' + Date.now().toString().slice(-6);
  const created = await prisma.$transaction(async (tx) => {
    const entry = await tx.journalEntry.create({
      data: {
        orgId,
        entryNumber,
        date: body.date || '2026-12-10',
        period: body.period || '2026-12',
        description: body.description || 'قيد يومية',
        reference: body.reference || entryNumber,
        status: 'Posted',
        createdBy: userId,
        approvedBy: body.approvedBy || null,
        lines: {
          create: (body.lines || []).map((l) => ({
            orgId,
            accountCode: l.accountCode,
            debit: fromScaledBigInt(toScaledBigInt(l.debit), 4),
            credit: fromScaledBigInt(toScaledBigInt(l.credit), 4),
          })),
        },
      },
    });
    return entry;
  });

  return NextResponse.json({ ok: true, mode: 'postgres', orgId, id: created.id, status: 'Posted' });
}

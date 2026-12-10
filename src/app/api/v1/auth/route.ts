import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { signSession } from '@/lib/session';

interface AuthUser {
  id: string;
  orgId: string;
  role: string;
  passwordHash: string;
}

// TODO: Replace with Prisma User query once User model is added in Phase 3.
async function findUserByEmail(_email: string): Promise<AuthUser | null> {
  return null;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [saltHex, hashHex] = parts;
  const derived = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

const INVALID_CREDENTIALS_MSG = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';

export async function POST(request: Request) {
  const secret = process.env.SESSION_SECRET || '';
  if (!secret || secret.length < 32) {
    return NextResponse.json({ error: 'إعدادات الجلسة غير مكتملة' }, { status: 500 });
  }

  const body = (await request.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!process.env.DATABASE_URL) {
    const demoUid = email ? `demo:${email}` : 'demo-user';
    const token = await signSession({ uid: demoUid, orgId: 'demo-org', role: 'ADMIN' }, secret, 8 * 3600);
    const res = NextResponse.json({ ok: true, demo: true });
    res.cookies.set('nexora_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 8 * 3600,
    });
    return res;
  }

  if (!email || !password) {
    return NextResponse.json({ error: INVALID_CREDENTIALS_MSG }, { status: 401 });
  }

  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: INVALID_CREDENTIALS_MSG }, { status: 401 });
  }

  const token = await signSession({ uid: user.id, orgId: user.orgId, role: user.role }, secret, 8 * 3600);
  const res = NextResponse.json({ ok: true });
  res.cookies.set('nexora_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 8 * 3600,
  });
  return res;
}

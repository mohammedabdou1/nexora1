import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySession } from '@/lib/session';

const PUBLIC_PATHS = ['/login', '/welcome', '/api/v1/auth', '/api/v1/auth/logout'];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/_next/') || pathname === '/favicon.ico' || isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const secret = process.env.SESSION_SECRET || '';
  if (!secret || secret.length < 32) {
    return NextResponse.json(
      { error: 'خطأ في إعدادات الخادم: SESSION_SECRET غير مضبوط' },
      { status: 500 }
    );
  }

  const token = request.cookies.get('nexora_session')?.value || '';
  const session = await verifySession(token, secret);

  if (!session) {
    if (!process.env.DATABASE_URL) {
      const headers = new Headers(request.headers);
      headers.set('x-org-id', 'demo-org');
      headers.set('x-user-id', 'demo-user');
      headers.set('x-user-role', 'ADMIN');
      return NextResponse.next({ request: { headers } });
    }
    if (pathname.startsWith('/api/v1/')) {
      return NextResponse.json(
        { error: 'غير مصرح: يلزم تسجيل الدخول بجلسة صالحة' },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const headers = new Headers(request.headers);
  headers.set('x-org-id', session.orgId);
  headers.set('x-user-id', session.uid);
  headers.set('x-user-role', session.role);

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

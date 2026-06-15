import { NextResponse } from 'next/server';

function base64urlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return atob(str);
}

export async function middleware(request) {
  const secret = process.env.AUTH_SECRET || process.env.DASHBOARD_PASSWORD || 'admin';
  const token = request.cookies.get('dashboard_auth')?.value;

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const dotIdx = token.indexOf('.');
  if (dotIdx === -1) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const data = token.substring(0, dotIdx);
  const sig = token.substring(dotIdx + 1);

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBytes = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  const expectedSig = Array.from(new Uint8Array(sigBytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (sig !== expectedSig) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    const payload = JSON.parse(base64urlDecode(data));
    const pathname = request.nextUrl.pathname;

    // Admin-only routes: non-admin users get redirected to /documents
    const adminOnlyRoutes = ['/prompts'];
    if (adminOnlyRoutes.some((r) => pathname.startsWith(r)) && payload.role !== 'admin') {
      return NextResponse.redirect(new URL('/documents', request.url));
    }

    const response = NextResponse.next();
    response.headers.set('x-user-role', payload.role || 'admin');
    response.headers.set('x-user-name', payload.username || '');
    if (payload.teamMemberName) {
      response.headers.set('x-team-member', payload.teamMemberName);
    }
    return response;
  } catch {
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

export const config = {
  matcher: ['/', '/documents', '/prompts', '/agents/:path*'],
};

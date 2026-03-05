import { NextResponse } from 'next/server';

export async function middleware(request) {
    const password = process.env.DASHBOARD_PASSWORD || 'admin';

    // Generate expected token using Web Crypto (Edge-compatible)
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode('dashboard_authenticated'));
    const expectedToken = Array.from(new Uint8Array(sig))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

    const token = request.cookies.get('dashboard_auth')?.value;

    if (token !== expectedToken) {
        const loginUrl = new URL('/login', request.url);
        return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/'],
};

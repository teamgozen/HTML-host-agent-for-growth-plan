import { NextResponse } from 'next/server';
import { createHmac } from 'crypto';

const PASSWORD = process.env.DASHBOARD_PASSWORD || 'admin';

function generateToken() {
    return createHmac('sha256', PASSWORD).update('dashboard_authenticated').digest('hex');
}

function isValidToken(token) {
    return token === generateToken();
}

// GET — check authentication status
export async function GET(request) {
    const token = request.cookies.get('dashboard_auth')?.value;
    return NextResponse.json({ authenticated: isValidToken(token) });
}

// POST — login
export async function POST(request) {
    try {
        const { password } = await request.json();

        if (!password) {
            return NextResponse.json(
                { status: 'error', message: 'Password is required' },
                { status: 400 }
            );
        }

        if (password !== PASSWORD) {
            return NextResponse.json(
                { status: 'error', message: 'Invalid password' },
                { status: 401 }
            );
        }

        const token = generateToken();
        const response = NextResponse.json({
            status: 'success',
            message: 'Authenticated successfully',
        });

        response.cookies.set('dashboard_auth', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 7, // 7 days
        });

        return response;
    } catch {
        return NextResponse.json(
            { status: 'error', message: 'Invalid request' },
            { status: 400 }
        );
    }
}

// DELETE — logout
export async function DELETE() {
    const response = NextResponse.json({
        status: 'success',
        message: 'Logged out',
    });

    response.cookies.set('dashboard_auth', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
    });

    return response;
}

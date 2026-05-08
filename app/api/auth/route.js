import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';
import { hashPassword, verifyPassword, generateAuthToken, verifyAuthToken } from '@/lib/auth';
import { randomUUID } from 'crypto';

const DEFAULT_PASSWORD = process.env.DASHBOARD_PASSWORD || 'admin';

async function ensureDefaultAdmin() {
  const col = await getCollection('users');
  const count = await col.countDocuments();
  if (count === 0) {
    await col.insertOne({
      id: randomUUID(),
      username: 'admin',
      passwordHash: hashPassword(DEFAULT_PASSWORD),
      role: 'admin',
      teamMemberName: null,
      createdAt: new Date().toISOString(),
    });
  }
}

export async function GET(request) {
  try {
    const token = request.cookies.get('dashboard_auth')?.value;
    const payload = verifyAuthToken(token);

    if (!payload) {
      return NextResponse.json({ authenticated: false });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: payload.id,
        username: payload.username,
        role: payload.role,
        teamMemberName: payload.teamMemberName || null,
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false });
  }
}

export async function POST(request) {
  try {
    const { username, password } = await request.json();

    if (!username?.trim() || !password) {
      return NextResponse.json(
        { status: 'error', message: 'Username and password are required' },
        { status: 400 }
      );
    }

    await ensureDefaultAdmin();

    const col = await getCollection('users');
    const user = await col.findOne({
      username: username.trim().toLowerCase(),
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { status: 'error', message: 'Invalid username or password' },
        { status: 401 }
      );
    }

    const tokenPayload = {
      id: user.id,
      username: user.username,
      role: user.role,
      teamMemberName: user.teamMemberName || null,
    };

    const token = generateAuthToken(tokenPayload);

    const response = NextResponse.json({
      status: 'success',
      message: 'Authenticated successfully',
      user: tokenPayload,
    });

    response.cookies.set('dashboard_auth', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json(
      { status: 'error', message: 'Invalid request' },
      { status: 400 }
    );
  }
}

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

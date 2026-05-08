import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';
import { hashPassword, verifyAuthToken } from '@/lib/auth';
import { randomUUID } from 'crypto';

function getUser(request) {
  const token = request.cookies.get('dashboard_auth')?.value;
  return verifyAuthToken(token);
}

export async function GET(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { status: 'error', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const col = await getCollection('users');
    const users = await col
      .find({}, { projection: { passwordHash: 0 } })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ status: 'success', users });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { status: 'error', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { username, password, role, teamMemberName } = body;

    if (!username?.trim() || !password || !role) {
      return NextResponse.json(
        { status: 'error', message: 'username, password, and role are required' },
        { status: 400 }
      );
    }

    if (!['admin', 'user', 'team'].includes(role)) {
      return NextResponse.json(
        { status: 'error', message: 'role must be admin, user, or team' },
        { status: 400 }
      );
    }

    if (role === 'team' && !teamMemberName?.trim()) {
      return NextResponse.json(
        { status: 'error', message: 'teamMemberName is required for team role' },
        { status: 400 }
      );
    }

    const col = await getCollection('users');
    const existing = await col.findOne({
      username: { $regex: new RegExp(`^${username.trim()}$`, 'i') },
    });
    if (existing) {
      return NextResponse.json(
        { status: 'error', message: 'Username already exists' },
        { status: 409 }
      );
    }

    const newUser = {
      id: randomUUID(),
      username: username.trim().toLowerCase(),
      passwordHash: hashPassword(password),
      role,
      teamMemberName: role === 'team' ? teamMemberName.trim() : null,
      createdAt: new Date().toISOString(),
    };

    await col.insertOne(newUser);

    const { passwordHash, ...safeUser } = newUser;
    return NextResponse.json({ status: 'success', user: safeUser }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { status: 'error', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { status: 'error', message: 'id is required' },
        { status: 400 }
      );
    }

    if (id === user.id) {
      return NextResponse.json(
        { status: 'error', message: 'Cannot delete your own account' },
        { status: 400 }
      );
    }

    const col = await getCollection('users');
    const result = await col.deleteOne({ id });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { status: 'error', message: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ status: 'success', message: 'User deleted' });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

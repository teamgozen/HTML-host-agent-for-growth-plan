import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';
import { verifyAuthToken } from '@/lib/auth';

function getUser(request) {
  const token = request.cookies.get('dashboard_auth')?.value;
  return verifyAuthToken(token);
}

export async function GET(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ status: 'error', message: 'Admin access required' }, { status: 403 });
    }

    const col = await getCollection('agent_templates');
    const templates = await col.find({}).sort({ name: 1 }).toArray();

    return NextResponse.json({ status: 'success', templates });
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ status: 'error', message: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { name, action, mailboxNames, passwordOption, password, mailboxType } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ status: 'error', message: 'Template name required' }, { status: 400 });
    }
    if (!mailboxNames || !Array.isArray(mailboxNames) || mailboxNames.length === 0) {
      return NextResponse.json({ status: 'error', message: 'Mailbox names required' }, { status: 400 });
    }

    const col = await getCollection('agent_templates');
    const doc = {
      name: name.trim(),
      action: action || 'create',
      mailboxNames,
      passwordOption: passwordOption || 'random',
      password: password || '',
      mailboxType: mailboxType || 'standard',
      createdAt: new Date(),
    };

    const existing = await col.findOne({ name: doc.name });
    if (existing) {
      await col.updateOne({ name: doc.name }, { $set: doc });
    } else {
      await col.insertOne(doc);
    }

    return NextResponse.json({ status: 'success' });
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ status: 'error', message: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const name = searchParams.get('name');

    const col = await getCollection('agent_templates');

    if (name) {
      await col.deleteOne({ name });
      return NextResponse.json({ status: 'success' });
    }

    await col.deleteMany({});
    return NextResponse.json({ status: 'success' });
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500 });
  }
}

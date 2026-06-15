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

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);

    const col = await getCollection('agent_history');
    const runs = await col
      .find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .project({ csv: 0 })
      .toArray();

    return NextResponse.json({ status: 'success', runs });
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
    const { action, domains, mailboxNames, summary, results, csv, stopped } = body;

    if (!action || !summary) {
      return NextResponse.json({ status: 'error', message: 'action and summary required' }, { status: 400 });
    }

    const col = await getCollection('agent_history');
    const doc = {
      action,
      domains: domains || [],
      mailboxNames: mailboxNames || [],
      summary,
      results: results || [],
      stopped: stopped || false,
      createdAt: new Date(),
    };
    if (csv) doc.csv = csv;

    await col.insertOne(doc);

    return NextResponse.json({ status: 'success', id: doc._id });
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
    const id = searchParams.get('id');

    const col = await getCollection('agent_history');

    if (id) {
      const { ObjectId } = await import('mongodb');
      await col.deleteOne({ _id: new ObjectId(id) });
      return NextResponse.json({ status: 'success' });
    }

    await col.deleteMany({});
    return NextResponse.json({ status: 'success' });
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500 });
  }
}

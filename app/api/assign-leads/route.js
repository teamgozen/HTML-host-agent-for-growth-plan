import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';
import { verifyAuthToken } from '@/lib/auth';
import { randomUUID } from 'crypto';

function getUser(request) {
  const token = request.cookies.get('dashboard_auth')?.value;
  return verifyAuthToken(token);
}

function normalizeLinkedinUrl(url) {
  if (!url) return '';
  let u = url.trim().toLowerCase();
  u = u.replace(/\/+$/, '');
  u = u.replace(/^https?:\/\/(www\.)?/, '');
  return u;
}

// POST — bulk assign leads by LinkedIn URL
export async function POST(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { status: 'error', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const { urls, assignTo } = await request.json();

    if (!urls || !Array.isArray(urls) || urls.length === 0) {
      return NextResponse.json(
        { status: 'error', message: 'urls array is required' },
        { status: 400 }
      );
    }

    if (urls.length > 100) {
      return NextResponse.json(
        { status: 'error', message: 'Maximum 100 URLs per batch' },
        { status: 400 }
      );
    }

    if (!assignTo?.trim()) {
      return NextResponse.json(
        { status: 'error', message: 'assignTo (team member name) is required' },
        { status: 400 }
      );
    }

    const docCol = await getCollection('documents');
    const allDocs = await docCol.find({}, { projection: { id: 1, name: 1, slug: 1, linkedinUrl: 1, assignedTo: 1 } }).toArray();

    const docByLinkedin = {};
    for (const doc of allDocs) {
      if (doc.linkedinUrl) {
        const key = normalizeLinkedinUrl(doc.linkedinUrl);
        if (key) docByLinkedin[key] = doc;
      }
    }

    const assigned = [];
    const notFound = [];
    const alreadyAssigned = [];

    for (const rawUrl of urls) {
      const trimmed = rawUrl.trim();
      if (!trimmed) continue;

      const normalized = normalizeLinkedinUrl(trimmed);
      const doc = docByLinkedin[normalized];

      if (!doc) {
        notFound.push(trimmed);
      } else if (doc.assignedTo === assignTo.trim()) {
        alreadyAssigned.push({ url: trimmed, name: doc.name, slug: doc.slug });
      } else {
        await docCol.updateOne(
          { id: doc.id },
          { $set: { assignedTo: assignTo.trim(), assignedAt: new Date().toISOString(), updatedAt: new Date().toISOString() } }
        );
        assigned.push({ url: trimmed, name: doc.name, slug: doc.slug });
      }
    }

    const historyCol = await getCollection('assign_history');
    const historyEntry = {
      id: randomUUID(),
      assignedTo: assignTo.trim(),
      assignedBy: user.username,
      totalInput: urls.filter((u) => u.trim()).length,
      assignedCount: assigned.length,
      notFoundCount: notFound.length,
      alreadyAssignedCount: alreadyAssigned.length,
      assigned,
      notFound,
      alreadyAssigned,
      createdAt: new Date().toISOString(),
    };
    await historyCol.insertOne(historyEntry);

    return NextResponse.json({
      status: 'success',
      result: {
        assigned,
        notFound,
        alreadyAssigned,
        summary: {
          total: urls.filter((u) => u.trim()).length,
          assigned: assigned.length,
          notFound: notFound.length,
          alreadyAssigned: alreadyAssigned.length,
        },
      },
      historyId: historyEntry.id,
    });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

// GET — fetch assignment history
export async function GET(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { status: 'error', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const col = await getCollection('assign_history');
    const history = await col.find({}).sort({ createdAt: -1 }).limit(50).toArray();

    return NextResponse.json({ status: 'success', history });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

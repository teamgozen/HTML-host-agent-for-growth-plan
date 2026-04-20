import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';
import { randomUUID } from 'crypto';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const docId = searchParams.get('docId');

    const col = await getCollection('notes');

    if (docId) {
      const notes = await col.find({ docId }).sort({ createdAt: -1 }).toArray();
      return NextResponse.json({ status: 'success', notes });
    }

    const pipeline = [
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$docId',
          latestNote: { $first: '$text' },
          latestAt: { $first: '$createdAt' },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          docId: '$_id',
          latestNote: 1,
          latestAt: 1,
          count: 1,
        },
      },
    ];

    const previews = await col.aggregate(pipeline).toArray();
    return NextResponse.json({ status: 'success', previews });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { docId, text } = body;

    if (!docId || !text || !text.trim()) {
      return NextResponse.json(
        { status: 'error', message: 'docId and text are required' },
        { status: 400 }
      );
    }

    const col = await getCollection('notes');
    const note = {
      id: randomUUID(),
      docId,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };

    await col.insertOne(note);
    return NextResponse.json({ status: 'success', note }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { status: 'error', message: 'id is required' },
        { status: 400 }
      );
    }

    const col = await getCollection('notes');
    const result = await col.deleteOne({ id });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { status: 'error', message: 'Note not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ status: 'success', message: 'Note deleted' });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

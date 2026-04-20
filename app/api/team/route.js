import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';
import { randomUUID } from 'crypto';

export async function GET() {
  try {
    const col = await getCollection('team');
    const members = await col.find({}).sort({ name: 1 }).toArray();
    return NextResponse.json({ status: 'success', members });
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
    const { name } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { status: 'error', message: 'Name is required' },
        { status: 400 }
      );
    }

    const col = await getCollection('team');

    const existing = await col.findOne({
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
    });
    if (existing) {
      return NextResponse.json(
        { status: 'error', message: 'Person already exists' },
        { status: 409 }
      );
    }

    const member = {
      id: randomUUID(),
      name: name.trim(),
      createdAt: new Date().toISOString(),
    };

    await col.insertOne(member);
    return NextResponse.json({ status: 'success', member }, { status: 201 });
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

    const col = await getCollection('team');
    const result = await col.deleteOne({ id });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { status: 'error', message: 'Person not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ status: 'success', message: 'Person removed' });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

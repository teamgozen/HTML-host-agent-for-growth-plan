import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';
import { verifyAuthToken } from '@/lib/auth';
import { randomUUID } from 'crypto';

function getUser(request) {
  const token = request.cookies.get('dashboard_auth')?.value;
  return verifyAuthToken(token);
}

function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// GET — list all prompts (admin only)
export async function GET(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { status: 'error', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const col = await getCollection('prompts');
    const prompts = await col.find({}).sort({ updatedAt: -1 }).toArray();

    return NextResponse.json({ status: 'success', prompts });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

// POST — create a new prompt
export async function POST(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { status: 'error', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const { name, content, description, category } = await request.json();

    if (!name?.trim()) {
      return NextResponse.json(
        { status: 'error', message: 'Prompt name is required' },
        { status: 400 }
      );
    }

    if (!content?.trim()) {
      return NextResponse.json(
        { status: 'error', message: 'Prompt content is required' },
        { status: 400 }
      );
    }

    const slug = slugify(name);
    if (!slug) {
      return NextResponse.json(
        { status: 'error', message: 'Invalid name — produces empty slug' },
        { status: 400 }
      );
    }

    const col = await getCollection('prompts');
    const existing = await col.findOne({ name: slug });
    if (existing) {
      return NextResponse.json(
        { status: 'error', message: `Prompt "${slug}" already exists` },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const prompt = {
      id: randomUUID(),
      name: slug,
      content: content.trim(),
      description: description?.trim() || '',
      category: category?.trim() || '',
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    await col.insertOne(prompt);
    return NextResponse.json({ status: 'success', prompt }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

// PATCH — update an existing prompt
export async function PATCH(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { status: 'error', message: 'Admin access required' },
        { status: 403 }
      );
    }

    const { id, content, description, category } = await request.json();

    if (!id) {
      return NextResponse.json(
        { status: 'error', message: 'Prompt id is required' },
        { status: 400 }
      );
    }

    const col = await getCollection('prompts');
    const existing = await col.findOne({ id });
    if (!existing) {
      return NextResponse.json(
        { status: 'error', message: 'Prompt not found' },
        { status: 404 }
      );
    }

    const updates = { updatedAt: new Date().toISOString() };
    if (content !== undefined) updates.content = content;
    if (description !== undefined) updates.description = description;
    if (category !== undefined) updates.category = category;

    const contentChanged = content !== undefined && content !== existing.content;
    if (contentChanged) {
      updates.version = (existing.version || 1) + 1;
    }

    const result = await col.findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: 'after' }
    );

    return NextResponse.json({ status: 'success', prompt: result });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

// DELETE — delete a prompt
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

    const col = await getCollection('prompts');
    const result = await col.deleteOne({ id });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { status: 'error', message: 'Prompt not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ status: 'success', message: 'Prompt deleted' });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

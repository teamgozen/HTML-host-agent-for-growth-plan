import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';

// GET /api/prompts/:name — public endpoint to fetch a prompt by name
export async function GET(request, { params }) {
  try {
    const { name } = await params;

    if (!name) {
      return NextResponse.json(
        { status: 'error', message: 'Prompt name is required' },
        { status: 400 }
      );
    }

    const col = await getCollection('prompts');
    const prompt = await col.findOne({ name: name.toLowerCase() });

    if (!prompt) {
      return NextResponse.json(
        { status: 'error', message: `Prompt "${name}" not found` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: 'success',
      prompt: {
        name: prompt.name,
        content: prompt.content,
        description: prompt.description || '',
        category: prompt.category || '',
        version: prompt.version || 1,
        updatedAt: prompt.updatedAt,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

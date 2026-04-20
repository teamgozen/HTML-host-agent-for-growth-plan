import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';

export async function POST(request) {
  try {
    const body = await request.json();
    const { slug, sessionId, eventType, timeOnPage } = body;

    if (!slug || !sessionId || !eventType) {
      return NextResponse.json(
        { status: 'error', message: 'Missing required fields' },
        { status: 400 }
      );
    }

    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const referrer = request.headers.get('referer') || '';

    const col = await getCollection('views');

    if (eventType === 'pageview') {
      await col.insertOne({
        slug,
        sessionId,
        ip,
        userAgent,
        referrer,
        timeOnPage: 0,
        startedAt: new Date().toISOString(),
        lastHeartbeat: new Date().toISOString(),
        isActive: true,
      });
    } else if (eventType === 'heartbeat') {
      await col.updateOne(
        { slug, sessionId, isActive: true },
        {
          $set: {
            timeOnPage: timeOnPage || 0,
            lastHeartbeat: new Date().toISOString(),
          },
        }
      );
    } else if (eventType === 'leave') {
      await col.updateOne(
        { slug, sessionId, isActive: true },
        {
          $set: {
            timeOnPage: timeOnPage || 0,
            lastHeartbeat: new Date().toISOString(),
            isActive: false,
            endedAt: new Date().toISOString(),
          },
        }
      );
    }

    return NextResponse.json({ status: 'ok' });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

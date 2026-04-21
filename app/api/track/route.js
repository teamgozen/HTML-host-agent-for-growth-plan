import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';

const INTERNAL_IPS = ['136.185.30.244', '49.206.118.254', '::1', '127.0.0.1'];

export async function POST(request) {
  try {
    const body = await request.json();
    const { slug, sessionId, eventType, timeOnPage, scrollPercent } = body;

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
    const isInternal = INTERNAL_IPS.includes(ip);

    const col = await getCollection('views');

    if (eventType === 'pageview') {
      await col.insertOne({
        slug,
        sessionId,
        ip,
        userAgent,
        referrer,
        timeOnPage: 0,
        scrollPercent: 0,
        isInternal,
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
            scrollPercent: scrollPercent || 0,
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
            scrollPercent: scrollPercent || 0,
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

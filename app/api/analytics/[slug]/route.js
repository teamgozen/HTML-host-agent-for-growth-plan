import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const col = await getCollection('views');

    const views = await col
      .find({ slug })
      .sort({ startedAt: -1 })
      .toArray();

    if (views.length === 0) {
      return NextResponse.json({
        status: 'success',
        slug,
        summary: {
          totalViews: 0,
          uniqueVisitors: 0,
          uniqueSessions: 0,
          totalTimeOnPage: 0,
          avgTimeOnPage: 0,
          maxScrollPercent: 0,
          avgScrollPercent: 0,
        },
        visitors: [],
      });
    }

    const internalIPs = ['136.185.30.244', '49.206.118.254', '::1', '127.0.0.1'];
    const externalViews = views.filter((v) => !internalIPs.includes(v.ip));
    const statsViews = externalViews.length > 0 ? externalViews : [];

    const uniqueIPs = [...new Set(statsViews.map((v) => v.ip))];
    const uniqueSessions = [...new Set(statsViews.map((v) => v.sessionId))];
    const totalTime = statsViews.reduce((sum, v) => sum + (v.timeOnPage || 0), 0);
    const maxScroll = statsViews.length > 0 ? Math.max(...statsViews.map((v) => v.scrollPercent || 0)) : 0;
    const avgScroll = statsViews.length > 0 ? Math.round(statsViews.reduce((s, v) => s + (v.scrollPercent || 0), 0) / statsViews.length) : 0;

    const visitorMap = new Map();
    for (const view of views) {
      const key = view.ip;
      if (!visitorMap.has(key)) {
        visitorMap.set(key, {
          ip: view.ip,
          userAgent: view.userAgent,
          isInternal: internalIPs.includes(view.ip),
          visits: [],
          totalTime: 0,
          visitCount: 0,
        });
      }
      const visitor = visitorMap.get(key);
      visitor.visits.push({
        sessionId: view.sessionId,
        startedAt: view.startedAt,
        endedAt: view.endedAt || null,
        lastHeartbeat: view.lastHeartbeat,
        timeOnPage: view.timeOnPage || 0,
        scrollPercent: view.scrollPercent || 0,
        referrer: view.referrer || '',
        isActive: view.isActive,
      });
      visitor.totalTime += view.timeOnPage || 0;
      visitor.maxScroll = Math.max(visitor.maxScroll || 0, view.scrollPercent || 0);
      visitor.visitCount += 1;
    }

    const visitors = Array.from(visitorMap.values()).map((v) => ({
      ...v,
      totalTime: Math.round(v.totalTime),
      browser: parseBrowser(v.userAgent),
      device: parseDevice(v.userAgent),
    }));

    return NextResponse.json({
      status: 'success',
      slug,
      summary: {
        totalViews: statsViews.length,
        uniqueVisitors: uniqueIPs.length,
        uniqueSessions: uniqueSessions.length,
        totalTimeOnPage: Math.round(totalTime),
        avgTimeOnPage: statsViews.length > 0 ? Math.round(totalTime / statsViews.length) : 0,
        maxScrollPercent: maxScroll,
        avgScrollPercent: avgScroll,
        lastViewedAt: statsViews[0]?.startedAt || views[0]?.startedAt,
        firstViewedAt: statsViews.length > 0 ? statsViews[statsViews.length - 1]?.startedAt : views[views.length - 1]?.startedAt,
      },
      visitors,
    });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

function parseBrowser(ua) {
  if (!ua || ua === 'unknown') return 'Unknown';
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('OPR') || ua.includes('Opera')) return 'Opera';
  if (ua.includes('Chrome') && !ua.includes('Edg')) return 'Chrome';
  if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Safari';
  return 'Other';
}

function parseDevice(ua) {
  if (!ua || ua === 'unknown') return 'Unknown';
  if (/Mobile|Android.*Mobile|iPhone|iPod/.test(ua)) return 'Mobile';
  if (/iPad|Android(?!.*Mobile)|Tablet/.test(ua)) return 'Tablet';
  return 'Desktop';
}

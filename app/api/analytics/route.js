import { NextResponse } from 'next/server';
import { getCollection, ensureIndexes } from '@/lib/mongodb';

let indexesCreated = false;

export async function GET() {
  try {
    if (!indexesCreated) {
      await ensureIndexes();
      indexesCreated = true;
    }
    const col = await getCollection('views');

    const pipeline = [
      {
        $group: {
          _id: '$slug',
          totalViews: { $sum: 1 },
          uniqueIPs: { $addToSet: '$ip' },
          uniqueSessions: { $addToSet: '$sessionId' },
          totalTimeOnPage: { $sum: '$timeOnPage' },
          avgTimeOnPage: { $avg: '$timeOnPage' },
          lastViewedAt: { $max: '$startedAt' },
          firstViewedAt: { $min: '$startedAt' },
        },
      },
      {
        $project: {
          _id: 0,
          slug: '$_id',
          totalViews: 1,
          uniqueVisitors: { $size: '$uniqueIPs' },
          uniqueSessions: { $size: '$uniqueSessions' },
          totalTimeOnPage: { $round: ['$totalTimeOnPage', 0] },
          avgTimeOnPage: { $round: ['$avgTimeOnPage', 0] },
          lastViewedAt: 1,
          firstViewedAt: 1,
        },
      },
      { $sort: { lastViewedAt: -1 } },
    ];

    const analytics = await col.aggregate(pipeline).toArray();

    return NextResponse.json({ status: 'success', analytics });
  } catch (error) {
    return NextResponse.json(
      { status: 'error', message: error.message },
      { status: 500 }
    );
  }
}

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
      { $match: { ip: { $nin: ['136.185.30.244', '49.206.118.254', '::1', '127.0.0.1'] } } },
      {
        $group: {
          _id: '$slug',
          totalViews: { $sum: 1 },
          uniqueIPs: { $addToSet: '$ip' },
          uniqueSessions: { $addToSet: '$sessionId' },
          totalTimeOnPage: { $sum: '$timeOnPage' },
          avgTimeOnPage: { $avg: '$timeOnPage' },
          maxScrollPercent: { $max: { $ifNull: ['$scrollPercent', 0] } },
          avgScrollPercent: { $avg: { $ifNull: ['$scrollPercent', 0] } },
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
          maxScrollPercent: { $round: ['$maxScrollPercent', 0] },
          avgScrollPercent: { $round: ['$avgScrollPercent', 0] },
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

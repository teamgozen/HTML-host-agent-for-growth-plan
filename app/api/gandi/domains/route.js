import { NextResponse } from 'next/server';
import { verifyAuthToken } from '@/lib/auth';

const GANDI_BASE = 'https://api.gandi.net/v5';

function getUser(request) {
  const token = request.cookies.get('dashboard_auth')?.value;
  return verifyAuthToken(token);
}

export async function GET(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ status: 'error', message: 'Admin access required' }, { status: 403 });
    }

    const apiKey = process.env.GANDI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ status: 'error', message: 'GANDI_API_KEY not configured' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode');

    if (mode === 'paginate') {
      const page = parseInt(searchParams.get('page') || '1', 10);
      const perPage = parseInt(searchParams.get('per_page') || '100', 10);

      const res = await fetch(
        `${GANDI_BASE}/domain/domains?page=${page}&per_page=${perPage}`,
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            Accept: 'application/json',
          },
        }
      );

      if (res.status !== 200) {
        const text = await res.text();
        return NextResponse.json(
          { status: 'error', message: `HTTP ${res.status}: ${text.substring(0, 300)}` },
          { status: res.status }
        );
      }

      const domains = await res.json();
      const totalCount = parseInt(res.headers.get('x-total-count') || '0', 10);
      const totalPages = Math.ceil(totalCount / perPage);

      const simplified = domains.map((d) => ({
        fqdn: d.fqdn,
        status: d.status,
        autorenew: d.autorenew,
        expiresAt: d.dates?.ends_at || null,
      }));

      return NextResponse.json({
        status: 'success',
        domains: simplified,
        totalCount,
        page,
        perPage,
        totalPages,
        hasMore: page < totalPages,
      });
    }

    const allDomains = [];
    let page = 1;
    const perPage = 100;
    let hasMore = true;

    while (hasMore) {
      const res = await fetch(
        `${GANDI_BASE}/domain/domains?page=${page}&per_page=${perPage}`,
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            Accept: 'application/json',
          },
        }
      );

      if (res.status !== 200) {
        const text = await res.text();
        return NextResponse.json(
          { status: 'error', message: `HTTP ${res.status}: ${text.substring(0, 300)}` },
          { status: res.status }
        );
      }

      const domains = await res.json();
      const totalCount = parseInt(res.headers.get('x-total-count') || '0', 10);
      const totalPages = Math.ceil(totalCount / perPage);

      for (const d of domains) {
        allDomains.push({
          fqdn: d.fqdn,
          status: d.status,
          autorenew: d.autorenew,
          expiresAt: d.dates?.ends_at || null,
        });
      }

      hasMore = page < totalPages;
      page++;
    }

    return NextResponse.json({
      status: 'success',
      domains: allDomains,
      totalCount: allDomains.length,
    });
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500 });
  }
}
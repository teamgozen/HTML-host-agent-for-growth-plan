import { NextResponse } from 'next/server';
import { verifyAuthToken } from '@/lib/auth';

const GANDI_BASE = 'https://api.gandi.net/v5';

function getUser(request) {
  const token = request.cookies.get('dashboard_auth')?.value;
  return verifyAuthToken(token);
}

function generatePassword(length = 16) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let pw = '';
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  for (let i = 0; i < length; i++) {
    pw += chars[arr[i] % chars.length];
  }
  return pw;
}

async function gandiFetch(path, options = {}) {
  const apiKey = process.env.GANDI_API_KEY;
  if (!apiKey) throw new Error('GANDI_API_KEY not configured');
  const res = await fetch(`${GANDI_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
  });
  return res;
}

export async function GET(request, { params }) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ status: 'error', message: 'Admin access required' }, { status: 403 });
    }

    const { domain } = await params;
    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || '1';
    const perPage = searchParams.get('per_page') || '100';

    const res = await gandiFetch(
      `/email/mailboxes/${domain}?page=${page}&per_page=${perPage}`
    );

    if (res.status !== 200) {
      const text = await res.text();
      return NextResponse.json(
        { status: 'error', message: `HTTP ${res.status}: ${text.substring(0, 300)}` },
        { status: res.status }
      );
    }

    const mailboxes = await res.json();
    const totalCount = parseInt(res.headers.get('x-total-count') || String(mailboxes.length), 10);

    return NextResponse.json({
      status: 'success',
      domain,
      mailboxes,
      totalCount,
    });
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ status: 'error', message: 'Admin access required' }, { status: 403 });
    }

    const { domain } = await params;
    const body = await request.json();
    const { login, password, mailboxType } = body;

    if (!login) {
      return NextResponse.json({ status: 'error', message: 'Login required' }, { status: 400 });
    }

    const pw = password || generatePassword();
    const mType = mailboxType || 'standard';

    const res = await gandiFetch(`/email/mailboxes/${domain}`, {
      method: 'POST',
      body: JSON.stringify({
        login,
        mailbox_type: mType,
        password: pw,
        aliases: [],
      }),
    });

    if (res.status === 200 || res.status === 201 || res.status === 202) {
      return NextResponse.json({
        status: 'success',
        message: `Mailbox ${login}@${domain} created`,
        email: `${login}@${domain}`,
        password: pw,
      });
    }

    if (res.status === 400) {
      const text = await res.text();
      if (text.toLowerCase().includes('already') || text.toLowerCase().includes('exist')) {
        return NextResponse.json({
          status: 'error',
          message: `${login}@${domain} already exists`,
        }, { status: 409 });
      }
      return NextResponse.json({ status: 'error', message: text.substring(0, 300) }, { status: 400 });
    }

    const text = await res.text();
    return NextResponse.json(
      { status: 'error', message: `HTTP ${res.status}: ${text.substring(0, 300)}` },
      { status: res.status }
    );
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ status: 'error', message: 'Admin access required' }, { status: 403 });
    }

    const { domain } = await params;
    const body = await request.json();
    const { mailboxId } = body;

    if (!mailboxId) {
      return NextResponse.json({ status: 'error', message: 'mailboxId required' }, { status: 400 });
    }

    const res = await gandiFetch(`/email/mailboxes/${domain}/${mailboxId}`, {
      method: 'DELETE',
    });

    if (res.status === 200 || res.status === 202 || res.status === 204) {
      return NextResponse.json({
        status: 'success',
        message: `Mailbox deleted from ${domain}`,
      });
    }

    const text = await res.text();
    return NextResponse.json(
      { status: 'error', message: `HTTP ${res.status}: ${text.substring(0, 300)}` },
      { status: res.status }
    );
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500 });
  }
}
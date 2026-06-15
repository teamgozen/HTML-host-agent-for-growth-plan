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
      ...(options.headers || {}),
    },
  });
  return res;
}

async function listAllMailboxes(domain) {
  const existing = new Set();
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const res = await gandiFetch(`/email/mailboxes/${domain}?page=${page}&per_page=100`, {
      headers: { Accept: 'application/json' },
    });

    if (res.status !== 200) {
      const text = await res.text();
      throw new Error(`List mailboxes failed (${res.status}): ${text.substring(0, 200)}`);
    }

    const mailboxes = await res.json();
    for (const mb of mailboxes) {
      existing.add(mb.login);
    }

    const totalCount = parseInt(res.headers.get('x-total-count') || '0', 10);
    hasMore = mailboxes.length > 0 && existing.size < totalCount;
    page++;

    if (hasMore) {
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  return existing;
}

async function listMailboxIds(domain, logins) {
  const mailMap = {};
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const res = await gandiFetch(`/email/mailboxes/${domain}?page=${page}&per_page=100`, {
      headers: { Accept: 'application/json' },
    });

    if (res.status !== 200) {
      const text = await res.text();
      throw new Error(`List mailboxes failed (${res.status}): ${text.substring(0, 200)}`);
    }

    const mailboxes = await res.json();
    for (const mb of mailboxes) {
      if (logins.includes(mb.login)) {
        mailMap[mb.login] = mb.id;
      }
    }

    const totalCount = parseInt(res.headers.get('x-total-count') || '0', 10);
    hasMore = mailboxes.length > 0 && (page * 100) < totalCount;
    page++;

    if (hasMore) {
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  return mailMap;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function ndjson(obj) {
  return new TextEncoder().encode(JSON.stringify(obj) + '\n');
}

export async function POST(request) {
  const user = getUser(request);
  if (!user || user.role !== 'admin') {
    return new Response(JSON.stringify({ status: 'error', message: 'Admin access required' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ status: 'error', message: 'Invalid JSON' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { domains, mailboxNames, passwordOption, password, mailboxType } = body;

  if (!domains || !Array.isArray(domains) || domains.length === 0) {
    return new Response(JSON.stringify({ status: 'error', message: 'Domains required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!mailboxNames || !Array.isArray(mailboxNames) || mailboxNames.length === 0) {
    return new Response(JSON.stringify({ status: 'error', message: 'Mailbox names required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const mType = mailboxType || 'standard';
  const total = domains.length * mailboxNames.length;
  const passwords = [];

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(ndjson({ type: 'start', total, domains: domains.length, mailboxes: mailboxNames.length }));

      let completed = 0;
      let created = 0;
      let exists = 0;
      let errored = 0;

      for (const domain of domains) {
        controller.enqueue(ndjson({ type: 'domain', domain }));

        let existingLogins;
        try {
          existingLogins = await listAllMailboxes(domain);
        } catch (err) {
          for (const login of mailboxNames) {
            completed++;
            errored++;
            controller.enqueue(ndjson({ type: 'result', domain, login, status: 'error', message: `Could not list mailboxes: ${err.message}`, completed, total }));
          }
          await sleep(1500);
          continue;
        }

        for (const login of mailboxNames) {
          if (existingLogins.has(login)) {
            completed++;
            exists++;
            passwords.push({ email: `${login}@${domain}`, password: '', status: 'already_exists' });
            controller.enqueue(ndjson({ type: 'result', domain, login, status: 'already_exists', completed, total }));
            continue;
          }

          let pw;
          if (passwordOption === 'random') {
            pw = generatePassword();
          } else {
            pw = password || generatePassword();
          }

          let done = false;

          for (let attempt = 0; attempt < 3; attempt++) {
            try {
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
                completed++;
                created++;
                passwords.push({ email: `${login}@${domain}`, password: pw, status: 'created' });
                controller.enqueue(ndjson({ type: 'result', domain, login, status: 'created', password: pw, completed, total }));
                done = true;
                break;
              }

              const text = await res.text();

              if (res.status === 400 && (text.includes('already exists') || text.includes('already exist'))) {
                completed++;
                exists++;
                passwords.push({ email: `${login}@${domain}`, password: '', status: 'already_exists' });
                controller.enqueue(ndjson({ type: 'result', domain, login, status: 'already_exists', completed, total }));
                done = true;
                break;
              }

              if (attempt < 2) {
                controller.enqueue(ndjson({ type: 'retry', domain, login, attempt: attempt + 1, message: `HTTP ${res.status}, retrying...` }));
                await sleep(2500 * (attempt + 1));
                continue;
              }

              completed++;
              errored++;
              controller.enqueue(ndjson({ type: 'result', domain, login, status: 'error', message: `HTTP ${res.status}: ${text.substring(0, 200)}`, completed, total }));
              done = true;
              break;
            } catch (err) {
              if (attempt < 2) {
                controller.enqueue(ndjson({ type: 'retry', domain, login, attempt: attempt + 1, message: err.message }));
                await sleep(2500 * (attempt + 1));
                continue;
              }
              completed++;
              errored++;
              controller.enqueue(ndjson({ type: 'result', domain, login, status: 'error', message: err.message, completed, total }));
              done = true;
              break;
            }
          }

          if (!done) {
            completed++;
            errored++;
            controller.enqueue(ndjson({ type: 'result', domain, login, status: 'error', message: 'Failed after 3 attempts', completed, total }));
          }

          await sleep(1500);
        }

        await sleep(1000);
      }

      const csvRows = ['email,password,status'];
      for (const p of passwords) {
        csvRows.push(`${p.email},${p.password},${p.status}`);
      }

      controller.enqueue(ndjson({
        type: 'done',
        summary: { total, created, exists, errors: errored },
        csv: csvRows.join('\n'),
      }));

      controller.close();
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-cache' },
  });
}

export async function DELETE(request) {
  const user = getUser(request);
  if (!user || user.role !== 'admin') {
    return new Response(JSON.stringify({ status: 'error', message: 'Admin access required' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ status: 'error', message: 'Invalid JSON' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { domains, mailboxNames } = body;

  if (!domains || !Array.isArray(domains) || domains.length === 0) {
    return new Response(JSON.stringify({ status: 'error', message: 'Domains required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!mailboxNames || !Array.isArray(mailboxNames) || mailboxNames.length === 0) {
    return new Response(JSON.stringify({ status: 'error', message: 'Mailbox names required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const total = domains.length * mailboxNames.length;

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(ndjson({ type: 'start', total, domains: domains.length, mailboxes: mailboxNames.length }));

      let completed = 0;
      let deleted = 0;
      let notFound = 0;
      let errored = 0;

      for (const domain of domains) {
        controller.enqueue(ndjson({ type: 'domain', domain }));

        let mailMap;
        try {
          mailMap = await listMailboxIds(domain, mailboxNames);
        } catch (err) {
          for (const name of mailboxNames) {
            completed++;
            errored++;
            controller.enqueue(ndjson({ type: 'result', domain, login: name, status: 'error', message: `Could not list mailboxes: ${err.message}`, completed, total }));
          }
          await sleep(1500);
          continue;
        }

        for (const login of mailboxNames) {
          if (!mailMap[login]) {
            completed++;
            notFound++;
            controller.enqueue(ndjson({ type: 'result', domain, login, status: 'not_found', completed, total }));
            continue;
          }

          try {
            const delRes = await gandiFetch(`/email/mailboxes/${domain}/${mailMap[login]}`, {
              method: 'DELETE',
            });

            if (delRes.status === 202 || delRes.status === 204 || delRes.status === 200) {
              completed++;
              deleted++;
              controller.enqueue(ndjson({ type: 'result', domain, login, status: 'deleted', completed, total }));
            } else {
              completed++;
              errored++;
              const text = await delRes.text();
              controller.enqueue(ndjson({ type: 'result', domain, login, status: 'error', message: `HTTP ${delRes.status}: ${text.substring(0, 200)}`, completed, total }));
            }
          } catch (err) {
            completed++;
            errored++;
            controller.enqueue(ndjson({ type: 'result', domain, login, status: 'error', message: err.message, completed, total }));
          }

          await sleep(1000);
        }

        await sleep(1000);
      }

      controller.enqueue(ndjson({
        type: 'done',
        summary: { total, deleted, notFound, errors: errored },
      }));

      controller.close();
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-cache' },
  });
}

export async function GET(request) {
  try {
    const user = getUser(request);
    if (!user || user.role !== 'admin') {
      return new Response(JSON.stringify({ status: 'error', message: 'Admin access required' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { searchParams } = new URL(request.url);
    const domain = searchParams.get('domain');
    if (!domain) {
      return new Response(JSON.stringify({ status: 'error', message: 'domain query param required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const listRes = await gandiFetch(`/email/mailboxes/${domain}`, {
      headers: { Accept: 'application/json' },
    });

    if (listRes.status !== 200) {
      const text = await listRes.text();
      return new Response(JSON.stringify({ status: 'error', message: `HTTP ${listRes.status}: ${text}` }), {
        status: listRes.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const mailboxes = await listRes.json();
    return new Response(JSON.stringify({ status: 'success', domain, mailboxes }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ status: 'error', message: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

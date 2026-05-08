import { createHmac, createHash } from 'crypto';

const SECRET = process.env.AUTH_SECRET || process.env.DASHBOARD_PASSWORD || 'admin';
const SALT = 'doc-hub-v2';

export function hashPassword(password) {
  return createHash('sha256').update(password + SALT).digest('hex');
}

export function verifyPassword(password, hash) {
  return hashPassword(password) === hash;
}

export function generateAuthToken(payload) {
  const data = Buffer.from(JSON.stringify(payload))
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const sig = createHmac('sha256', SECRET).update(data).digest('hex');
  return `${data}.${sig}`;
}

export function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx === -1) return null;

  const data = token.substring(0, dotIdx);
  const sig = token.substring(dotIdx + 1);
  const expectedSig = createHmac('sha256', SECRET).update(data).digest('hex');
  if (sig !== expectedSig) return null;

  try {
    let b64 = data.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    return JSON.parse(Buffer.from(b64, 'base64').toString());
  } catch {
    return null;
  }
}

import 'server-only';
import { cookies, headers } from 'next/headers';
import { createHash, timingSafeEqual } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'ru_admin';
export const SESSION_AUDIENCE = 'ramys-universe-admin';
const TTL = 60 * 60 * 12; // 12h

export function authConfigured() {
  return !!process.env.ADMIN_PASSWORD && (process.env.AUTH_SECRET?.length ?? 0) >= 32;
}

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error('AUTH_SECRET must be set (32+ characters).');
  return new TextEncoder().encode(s);
}

/** Constant-time password comparison (hashing first equalises lengths). */
export function passwordMatches(input: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const a = createHash('sha256').update(input).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function createSession() {
  const token = await new SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('owner')
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${TTL}s`)
    .sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: TTL,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function isAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !authConfigured()) return false;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: SESSION_AUDIENCE, algorithms: ['HS256'] });
    return payload.role === 'admin';
  } catch {
    return false;
  }
}

/** Rejects cross-site requests to admin APIs (defence in depth on top of SameSite=strict). */
export async function sameOrigin() {
  const h = await headers();
  const origin = h.get('origin');
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (!origin) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/* ── naive in-memory login throttle (per server instance) ── */
const attempts = new Map<string, { count: number; until: number }>();

export async function clientKey() {
  const h = await headers();
  return (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'local';
}

export function throttled(key: string) {
  const entry = attempts.get(key);
  return !!entry && entry.count >= 5 && entry.until > Date.now();
}

export function recordFailure(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.until < now) attempts.set(key, { count: 1, until: now + 15 * 60_000 });
  else entry.count += 1;
}

export function clearFailures(key: string) {
  attempts.delete(key);
}

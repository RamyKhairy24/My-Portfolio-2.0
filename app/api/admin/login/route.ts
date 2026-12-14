import { NextResponse } from 'next/server';
import {
  authConfigured,
  clearFailures,
  clientKey,
  createSession,
  passwordMatches,
  recordFailure,
  sameOrigin,
  throttled,
} from '@/lib/auth';

export async function POST(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  if (!authConfigured()) {
    return NextResponse.json(
      { error: 'Admin is not configured. Set ADMIN_PASSWORD and AUTH_SECRET (32+ chars).' },
      { status: 503 }
    );
  }
  const key = await clientKey();
  if (throttled(key)) {
    return NextResponse.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 });
  }
  const body = (await req.json().catch(() => ({}))) as { password?: unknown };
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password || !passwordMatches(password)) {
    recordFailure(key);
    await new Promise((r) => setTimeout(r, 400));
    return NextResponse.json({ error: 'Wrong password.' }, { status: 401 });
  }
  clearFailures(key);
  await createSession();
  return NextResponse.json({ ok: true });
}

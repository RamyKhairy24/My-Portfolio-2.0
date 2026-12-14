'use client';

import { useState } from 'react';
import { Loader2, Lock } from 'lucide-react';

export default function AdminLogin() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }).catch(() => null);
    if (res?.ok) {
      window.location.href = '/admin';
      return;
    }
    const data = (await res?.json().catch(() => ({}))) as { error?: string } | undefined;
    setError(data?.error ?? 'Could not reach the server.');
    setBusy(false);
  };

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-void px-5">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{ background: 'radial-gradient(50% 40% at 50% 40%, rgba(201,169,110,0.10), transparent 70%)' }}
      />
      <form onSubmit={submit} className="glass relative w-full max-w-sm rounded-3xl p-8 sm:p-10">
        <span className="rk-mark rk-gold mx-auto block h-16 w-14" role="img" aria-label="RK" />
        <h1 className="mt-6 text-center font-serif text-3xl italic text-cream">Mission control</h1>
        <p className="eyebrow mt-2 text-center text-cream/40">Ramy&apos;s Universe · Admin</p>

        <label htmlFor="pw" className="eyebrow mt-10 block text-cream/50">
          Password
        </label>
        <div className="mt-3 flex items-center gap-3 border-b border-cream/15 pb-2 focus-within:border-gold">
          <Lock size={15} className="text-cream/40" />
          <input
            id="pw"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-transparent text-cream outline-none"
          />
        </div>
        {error && <p className="mt-4 text-sm text-red-300/90">{error}</p>}
        <button
          disabled={busy}
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-cream py-3.5 font-wide text-[11px] font-semibold uppercase tracking-[0.25em] text-void transition-colors hover:bg-gold-soft disabled:opacity-60"
        >
          {busy && <Loader2 size={14} className="animate-spin" />}
          Enter
        </button>
      </form>
    </main>
  );
}

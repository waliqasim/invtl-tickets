'use client';
// tickets.theinvtl.com/find → already registered? We email your passes and car status.
import { useState } from 'react';

export default function FindPassPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/find-pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Something went wrong. Try again.');
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-black text-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
        <a href="https://theinvtl.com" className="font-sans text-xl font-bold tracking-[0.32em]">INVTL</a>
        <a href="https://theinvtl.com" className="font-mono text-[11px] uppercase tracking-[0.16em] opacity-75 hover:opacity-100">Back to site</a>
      </header>

      <section className="mx-auto w-full max-w-xl flex-1 px-4 pb-16 pt-8 md:pt-14">
        <a href="/" className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-neutral-400 hover:text-white">← Back</a>
        <h1 className="mb-3 mt-2 text-[clamp(34px,7vw,56px)] font-bold uppercase leading-[0.95]">Find my pass</h1>
        <p className="mb-8 text-neutral-400">
          Already registered? Enter the email you used. We&apos;ll email you your passes and the status of any car you applied with.
        </p>

        {sent ? (
          <div className="border border-white p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-neutral-400">Check your inbox</p>
            <p className="mt-2 text-lg">
              If <b>{email}</b> is registered, your passes are on the way. It can take a minute. Check spam too.
            </p>
            <button onClick={() => setSent(false)} className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] underline">
              Try another email
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="border border-white p-6 sm:p-8">
            {error && (
              <div role="alert" className="mb-4 border border-white px-3.5 py-3 text-sm">
                {error}
              </div>
            )}
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-400">Email</span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border border-neutral-700 bg-black px-3.5 py-3 text-base outline-none focus:border-white"
              />
            </label>
            <button
              type="submit"
              disabled={busy || !email}
              className="mt-6 w-full bg-white py-4 font-mono text-[12px] font-semibold uppercase tracking-[0.2em] text-black disabled:opacity-50"
            >
              {busy ? 'Sending…' : 'Email me my pass'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

// POST { email } → emails that person every pass and car application they have.
// Always answers the same way, so nobody can use it to check someone else's email.
import { NextResponse } from 'next/server';
import { adminDb, formatShowDate, padNo, siteUrl, toEventView } from '@/lib/registrations/server';
import { PASS_TYPES, passTypeOf } from '@/lib/registrations/passTypes';

export const dynamic = 'force-dynamic';

const FROM = process.env.PASS_EMAIL_FROM ?? 'INVTL <passes@theinvtl.com>';

function esc(s: string) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const CAR_STATUS: Record<string, string> = {
  pending: 'IN REVIEW',
  accepted: 'ACCEPTED',
  declined: 'NOT SELECTED',
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { email?: string };
  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
  const at = email.indexOf('@');
  if (at < 1 || email.lastIndexOf('.') < at + 2 || email.includes(' ')) {
    return NextResponse.json({ error: "That email doesn't look right. Check it and try again." }, { status: 400 });
  }

  const db = adminDb();
  const [{ data: regs }, { data: cars }] = await Promise.all([
    db.from('registrations').select('*').ilike('email', email).neq('status', 'cancelled'),
    db.from('vehicle_submissions').select('*').ilike('email', email),
  ]);

  const eventIds = Array.from(
    new Set([...(regs ?? []).map((r) => r.event_id), ...(cars ?? []).map((c) => c.event_id)].filter(Boolean)),
  );
  const { data: evRows } = eventIds.length
    ? await db.from('events').select('*').in('id', eventIds)
    : { data: [] as Record<string, unknown>[] };
  const events = new Map((evRows ?? []).map((e) => [e.id as string, toEventView(e)]));

  const ok = NextResponse.json({ ok: true });
  if (!(regs ?? []).length && !(cars ?? []).length) return ok;

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error('find-pass: RESEND_API_KEY is not set');
    return ok;
  }

  const cell = 'padding:14px 0;border-bottom:1px solid #2a2a2c;font-family:Helvetica,Arial,sans-serif';
  const passRows = (regs ?? [])
    .map((r) => {
      const ev = events.get(r.event_id);
      const t = PASS_TYPES[passTypeOf(r.pass_type)];
      const d = formatShowDate(ev?.dateISO ?? null);
      return `<tr><td style="${cell}">
<div style="display:inline-block;background:${t.bg};color:${t.fg};font:700 11px Menlo,monospace;letter-spacing:.12em;padding:4px 8px">${t.label.toUpperCase()}</div>
<div style="margin-top:8px;font-size:16px;font-weight:700;color:#fff">${esc(ev?.title ?? 'INVTL')} · Nº ${padNo(r.pass_number)}</div>
<div style="margin-top:2px;font:12px Menlo,monospace;color:#8e8e93">${d.short} ${d.dots}</div>
<a href="${siteUrl()}/pass/${r.pass_code}" style="display:inline-block;margin-top:10px;background:#fff;color:#000;font:700 12px Helvetica,Arial,sans-serif;letter-spacing:.16em;padding:10px 14px;text-decoration:none">OPEN PASS</a>
</td></tr>`;
    })
    .join('');

  const carRows = (cars ?? [])
    .map((c) => {
      const ev = events.get(c.event_id);
      const status = CAR_STATUS[c.status] ?? 'IN REVIEW';
      const tier = c.requested_tier === 'featured' ? 'Featured ($25)' : 'Main showcase';
      return `<tr><td style="${cell}">
<div style="font-size:16px;font-weight:700;color:#fff">${esc([c.vehicle_year, c.vehicle_make, c.vehicle_model].filter(Boolean).join(' '))}</div>
<div style="margin-top:2px;font:12px Menlo,monospace;color:#8e8e93">${esc(ev?.title ?? 'INVTL')} · ${tier}</div>
<div style="margin-top:8px;font:700 12px Menlo,monospace;letter-spacing:.12em;color:#fff">STATUS: ${status}</div>
</td></tr>`;
    })
    .join('');

  const section = (title: string, rows: string) =>
    rows
      ? `<p style="margin:26px 0 0;font:11px Menlo,monospace;letter-spacing:.16em;color:#8e8e93">${title}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #2a2a2c">${rows}</table>`
      : '';

  const html = `<!doctype html><html><body style="margin:0;background:#000;color:#fff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#000"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;border:1px solid #1d1d1f">
<tr><td align="center" style="padding:30px 20px 22px;font:700 22px Helvetica,Arial,sans-serif;letter-spacing:.32em;color:#fff">INVTL</td></tr>
<tr><td style="padding:0 30px 34px;font-family:Helvetica,Arial,sans-serif">
<h1 style="margin:0 0 8px;font-size:28px;color:#fff">Here's everything under this email.</h1>
<p style="margin:0;color:#cfcfd2;font-size:15px;line-height:1.5">Open your pass on your phone at the gate. Screenshots won't be accepted.</p>
${section('YOUR PASSES', passRows)}
${section('YOUR CAR APPLICATIONS', carRows)}
</td></tr>
<tr><td style="border-top:1px solid #1d1d1f;padding:18px 30px;font:11px Menlo,monospace;color:#8e8e93;letter-spacing:.1em">@THEINVTL · THEINVTL.COM</td></tr>
</table></td></tr></table></body></html>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: email, subject: 'Your INVTL passes', html }),
  });
  if (!res.ok) console.error('find-pass email failed', res.status, await res.text().catch(() => ''));
  return ok;
}

// POST { id, type: 'vip' | 'spectator' } → upgrade a guest to VIP (neon blue pass) or back to spectator.
import { NextResponse } from 'next/server';
import { adminDb, currentAdmin, getEventById, type Registration } from '@/lib/registrations/server';
import { sendPassEmail } from '@/lib/registrations/email';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!(await currentAdmin())) {
    return NextResponse.json({ error: 'Your Pitlane session has expired. Sign in again.' }, { status: 401 });
  }
  const { id, type } = (await req.json().catch(() => ({}))) as { id?: string; type?: string };
  if (!id) return NextResponse.json({ error: 'Missing guest.' }, { status: 400 });
  if (type !== 'vip' && type !== 'spectator') return NextResponse.json({ error: 'Type must be VIP or spectator.' }, { status: 400 });

  const db = adminDb();
  const { data: before } = await db.from('registrations').select('pass_type').eq('id', id).maybeSingle();
  const { data, error } = await db.from('registrations').update({ pass_type: type }).eq('id', id).select('*').maybeSingle();
  if (error) return NextResponse.json({ error: `Couldn't change the pass: ${error.message}` }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'That pass no longer exists.' }, { status: 404 });

  // Newly made VIP → email them their blue pass
  let emailed = false;
  const reg = data as Registration;
  if (type === 'vip' && before?.pass_type !== 'vip' && reg.status !== 'cancelled') {
    const ev = await getEventById(reg.event_id);
    if (ev) {
      const mail = await sendPassEmail('confirm', reg, ev);
      emailed = mail.ok;
      if (!mail.ok) console.error(mail.error);
    }
  }
  return NextResponse.json({ ok: true, row: data, emailed });
}

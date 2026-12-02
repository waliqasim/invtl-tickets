// GET ?code=… → the pass's current color and status, so an open pass updates itself.
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/registrations/server';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get('code') ?? '';
  if (!/^[a-z0-9]{8,32}$/i.test(code)) return NextResponse.json({ error: 'Bad pass link.' }, { status: 400 });
  const { data } = await adminDb().from('registrations').select('pass_type, status').eq('pass_code', code).maybeSingle();
  if (!data) return NextResponse.json({ error: 'Pass not found.' }, { status: 404 });
  return NextResponse.json(
    { type: data.pass_type ?? 'spectator', status: data.status },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

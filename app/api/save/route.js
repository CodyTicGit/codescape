import { NextResponse } from 'next/server';
import { getPlayerSave, upsertPlayerSave } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const username = (searchParams.get('username') || '').trim().slice(0, 24);

  if (!username) {
    return NextResponse.json({ error: 'Username is required' }, { status: 400 });
  }

  try {
    const save = await getPlayerSave(username);
    return NextResponse.json({ save });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const username = (body.username || '').trim().slice(0, 24);

    if (!username || !body.state || typeof body.code !== 'string') {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    await upsertPlayerSave({
      username,
      state: body.state,
      code: body.code,
      totalLevel: Number(body.totalLevel) || 6,
      gp: Number(body.gp) || 0,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
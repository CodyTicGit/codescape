import { NextResponse } from 'next/server';
import { getTopLeaderboard } from '@/lib/db';

export async function GET() {
  try {
    const entries = getTopLeaderboard(15);
    return NextResponse.json({ entries });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { updateChallengeStatus } from '@/lib/challenge-logic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const user = session as { id: string; timezone: string };
  const { id } = await params;

  // Run the update logic first
  const db = await getDb();
  let challenge = await updateChallengeStatus(id, user.id, user.timezone);

  if (!challenge) {
    return NextResponse.json({ error: 'Challenge not found' }, { status: 404 });
  }

  const days = await db.all('SELECT * FROM days WHERE challenge_id = ? ORDER BY day_number ASC', [id]);

  return NextResponse.json({ challenge, days });
}

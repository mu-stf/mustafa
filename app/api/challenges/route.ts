import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';
import { addDays, format } from 'date-fns';

const createChallengeSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  startDate: z.string(), // YYYY-MM-DD
});

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const user = session as { id: string };

  try {
    const body = await req.json();
    const { title, description, startDate } = createChallengeSchema.parse(body);
    const db = await getDb();
    const challengeId = generateId();

    // Create Challenge
    await db.run(
      `INSERT INTO challenges (id, user_id, title, description, start_date, status, current_day_index, created_at)
       VALUES (?, ?, ?, ?, ?, 'active', 0, ?)`,
      [challengeId, user.id, title, description, startDate, new Date().toISOString()]
    );

    // Create 30 Days
    const stmt = await db.prepare(
      `INSERT INTO days (id, challenge_id, day_number, status, date, note, proof_url)
       VALUES (?, ?, ?, 'pending', ?, '', '')`
    );

    const start = new Date(startDate);
    for (let i = 0; i < 30; i++) {
      const dayDate = addDays(start, i);
      await stmt.run(
        generateId(),
        challengeId,
        i + 1,
        format(dayDate, 'yyyy-MM-dd')
      );
    }
    await stmt.finalize();

    return NextResponse.json({ success: true, challengeId });
  } catch (error) {
    console.error('Create challenge error:', error);
    return NextResponse.json({ error: 'Failed to create challenge' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const user = session as { id: string };

  const db = await getDb();
  const challenges = await db.all(
    'SELECT * FROM challenges WHERE user_id = ? ORDER BY created_at DESC',
    [user.id]
  );

  return NextResponse.json({ challenges });
}

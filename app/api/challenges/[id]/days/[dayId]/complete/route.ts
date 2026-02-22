import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const completeDaySchema = z.object({
  note: z.string().optional(),
  proofUrl: z.string().optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; dayId: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const user = session as { id: string };

  const { id: challengeId, dayId } = await params;

  try {
    const body = await req.json();
    const { note, proofUrl } = completeDaySchema.parse(body);
    const db = await getDb();

    // Verify ownership
    const challenge = await db.get('SELECT user_id FROM challenges WHERE id = ?', [challengeId]);
    if (!challenge || challenge.user_id !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const day = await db.get('SELECT * FROM days WHERE id = ? AND challenge_id = ?', [dayId, challengeId]);
    if (!day) {
      return NextResponse.json({ error: 'Day not found' }, { status: 404 });
    }

    if (day.status !== 'pending') {
      return NextResponse.json({ error: 'Day already completed or missed' }, { status: 400 });
    }

    // Mark as completed
    await db.run(
      'UPDATE days SET status = ?, note = ?, proof_url = ?, completed_at = ? WHERE id = ?',
      ['completed', note || '', proofUrl || '', new Date().toISOString(), dayId]
    );

    // Compensation Logic
    // If this was a make-up day (day_number > 30), we need to mark the oldest "missed" day as "compensated"
    if (day.day_number > 30) {
      const oldestMissed = await db.get(
        'SELECT * FROM days WHERE challenge_id = ? AND status = "missed" ORDER BY day_number ASC LIMIT 1',
        [challengeId]
      );

      if (oldestMissed) {
        await db.run('UPDATE days SET status = "compensated" WHERE id = ?', [oldestMissed.id]);
      }
    }

    // Check if challenge is complete
    // All days <= 30 must be 'completed' or 'compensated'
    // AND no 'pending' make-up days exist?
    // Actually, level progression rule: "All 30 original days are completed OR All missed days have been fully compensated."
    
    // Let's check if there are any 'missed' days left.
    const missedCount = await db.get('SELECT count(*) as count FROM days WHERE challenge_id = ? AND status = "missed"', [challengeId]);
    
    // Also check if we are at day 30+ and everything is done
    // If missedCount is 0 AND we have reached the end of the current schedule
    
    // Simple check: If all days are completed/compensated, mark challenge as completed?
    // But we might still be on day 15.
    // So we only mark challenge complete if day_number >= 30 AND no missed days.
    
    const lastDay = await db.get('SELECT MAX(day_number) as maxDay FROM days WHERE challenge_id = ?', [challengeId]);
    
    if (lastDay.maxDay >= 30 && missedCount.count === 0) {
        // Also ensure all pending days are done? No, future days are pending.
        // We can't mark challenge as complete until the last day is actually done.
        // So we check if there are any 'pending' days with date <= today? No.
        
        // Challenge is complete when:
        // 1. We are past the original 30 days (or at the end of them)
        // 2. No missed days exist (all compensated)
        // 3. No pending make-up days exist
        
        const pendingMakeup = await db.get('SELECT count(*) as count FROM days WHERE challenge_id = ? AND status = "pending" AND day_number > 30', [challengeId]);
        const pendingOriginal = await db.get('SELECT count(*) as count FROM days WHERE challenge_id = ? AND status = "pending" AND day_number <= 30', [challengeId]);

        if (pendingMakeup.count === 0 && pendingOriginal.count === 0 && missedCount.count === 0) {
             await db.run('UPDATE challenges SET status = "completed" WHERE id = ?', [challengeId]);
        }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Complete day error:', error);
    return NextResponse.json({ error: 'Failed to complete day' }, { status: 500 });
  }
}

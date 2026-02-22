import { getDb, generateId } from '@/lib/db';
import { format, parseISO, addDays, isBefore, startOfDay } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

export async function updateChallengeStatus(challengeId: string, userId: string, timezone: string) {
  const db = await getDb();
  
  // Get challenge
  const challenge = await db.get('SELECT * FROM challenges WHERE id = ?', [challengeId]);
  if (!challenge || challenge.status !== 'active') return challenge;

  // Get all days
  const days = await db.all('SELECT * FROM days WHERE challenge_id = ? ORDER BY day_number ASC', [challengeId]);

  // Current time in user's timezone
  const now = new Date();
  const userNow = toZonedTime(now, timezone);
  const todayStr = format(userNow, 'yyyy-MM-dd');

  let updated = false;

  // Check for missed days
  for (const day of days) {
    if (day.status === 'pending') {
      // If day date is strictly before today (yesterday or earlier), it's missed
      if (day.date < todayStr) {
        // Mark as missed
        await db.run('UPDATE days SET status = ? WHERE id = ?', ['missed', day.id]);
        updated = true;

        // Add make-up day logic
        // Find the current last day number (need to query fresh each time to avoid duplicates if multiple days missed)
        const lastDay = await db.get('SELECT MAX(day_number) as maxDay FROM days WHERE challenge_id = ?', [challengeId]);
        const nextDayNum = (lastDay?.maxDay || 30) + 1;
        
        // Calculate date for new day: day after the last scheduled day
        const lastDayRecord = await db.get('SELECT date FROM days WHERE challenge_id = ? ORDER BY day_number DESC LIMIT 1', [challengeId]);
        
        // If lastDayRecord exists, add 1 day to it. Otherwise (shouldn't happen), add 1 day to today.
        const baseDate = lastDayRecord ? parseISO(lastDayRecord.date) : userNow;
        const nextDate = format(addDays(baseDate, 1), 'yyyy-MM-dd');

        await db.run(
          `INSERT INTO days (id, challenge_id, day_number, status, date, note, proof_url)
           VALUES (?, ?, ?, 'pending', ?, '', '')`,
          [generateId(), challengeId, nextDayNum, nextDate]
        );
      }
    }
  }

  // Strict Mode Check: If a make-up day was missed, fail the challenge
  // We check if any day with day_number > 30 is 'missed'
  const missedMakeupDays = await db.get(
    'SELECT count(*) as count FROM days WHERE challenge_id = ? AND status = "missed" AND day_number > 30',
    [challengeId]
  );

  if (missedMakeupDays && missedMakeupDays.count > 0) {
    await db.run('UPDATE challenges SET status = "failed" WHERE id = ?', [challengeId]);
    updated = true;
  }

  if (updated) {
    return await db.get('SELECT * FROM challenges WHERE id = ?', [challengeId]);
  }
  
  return challenge;
}

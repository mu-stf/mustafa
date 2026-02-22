import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { setSession } from '@/lib/auth';
import { z } from 'zod';

const verifySchema = z.object({
  email: z.string().email(),
  otp: z.string(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, otp } = verifySchema.parse(body);

    // Mock OTP check
    if (otp !== '123456') {
      return NextResponse.json({ error: 'Invalid OTP' }, { status: 400 });
    }

    const db = await getDb();
    const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    await setSession({ id: user.id, email: user.email, name: user.name, timezone: user.timezone });

    return NextResponse.json({ success: true, user: { id: user.id, name: user.name, email: user.email, timezone: user.timezone } });
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}

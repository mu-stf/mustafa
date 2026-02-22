import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { setSession } from '@/lib/auth';
import { z } from 'zod';

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  timezone: z.string(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, timezone } = registerSchema.parse(body);

    const db = await getDb();
    const existingUser = await db.get('SELECT * FROM users WHERE email = ?', [email]);

    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = generateId();

    await db.run(
      'INSERT INTO users (id, name, email, password_hash, timezone, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, name, email, hashedPassword, timezone, new Date().toISOString()]
    );

    // Auto-login after registration
    await setSession({ id: userId, email, name, timezone });

    return NextResponse.json({ success: true, user: { id: userId, name, email, timezone } });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}

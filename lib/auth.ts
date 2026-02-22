import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const SECRET_KEY = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-key-change-me');
const ALG = 'HS256';

export async function signSession(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(SECRET_KEY);
}

export async function verifySession(token: string) {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY, {
      algorithms: [ALG],
    });
    return payload;
  } catch (error) {
    return null;
  }
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;
  // console.log('getSession token:', token ? 'found' : 'missing');
  if (!token) return null;
  const payload = await verifySession(token);
  // console.log('getSession payload:', payload ? 'valid' : 'invalid');
  return payload;
}

export async function setSession(payload: any) {
  const token = await signSession(payload);
  const cookieStore = await cookies();
  // console.log('Setting session cookie...');
  cookieStore.set('session', token, {
    httpOnly: true,
    secure: true, // Always true for iframe support in AI Studio
    sameSite: 'none', // Required for cross-origin iframe
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete('session');
}

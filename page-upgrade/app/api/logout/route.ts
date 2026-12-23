import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { GALLETA } from '@/app/lib/token.ts';

export async function POST(): Promise<NextResponse> {
  (await cookies()).set(GALLETA, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
  return NextResponse.json({ datos: null });
}

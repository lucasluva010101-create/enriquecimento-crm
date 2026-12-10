import { NextResponse } from 'next/server';
import { COOKIE } from '@/lib/sessao';

export async function POST(req) {
  const res = NextResponse.redirect(new URL('/', req.url), 303);
  res.cookies.delete(COOKIE);
  return res;
}

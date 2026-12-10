// GET /entrar?t=... (link do e-mail) → abre a sessão do titular e vai para o painel.
import { NextResponse } from 'next/server';
import { lerToken } from '@/lib/token';
import { COOKIE, novaSessao, opcoesCookie } from '@/lib/sessao';

export const runtime = 'nodejs';

export async function GET(req) {
  const url = new URL(req.url);
  const link = lerToken(url.searchParams.get('t'), 'link');
  if (!link) return NextResponse.redirect(new URL('/?erro=link', url));

  const res = NextResponse.redirect(new URL('/painel', url));
  res.cookies.set(COOKIE, novaSessao(link.email), opcoesCookie);
  return res;
}

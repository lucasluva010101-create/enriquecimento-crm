// Checagem rápida: sem cookie de sessão, manda para /login.
// A verificação de verdade (assinatura, validade, usuário) é feita em cada página com exigirAdmin().
import { NextResponse } from 'next/server';

export default function proxy(req) {
  if (!req.cookies.get('sessao_admin')?.value) {
    return NextResponse.redirect(new URL('/login', req.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!login|_next/static|_next/image|favicon.ico|robots.txt).*)'],
};

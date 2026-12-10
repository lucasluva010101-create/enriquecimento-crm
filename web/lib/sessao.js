import 'server-only';
import { cookies } from 'next/headers';
import { criarToken, lerToken } from './token';

export const COOKIE = 'sessao';
export const SESSAO_TTL = 2 * 3600; // 2 h

export const opcoesCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: SESSAO_TTL,
};

export const novaSessao = (email) => criarToken({ uso: 'sessao', email }, SESSAO_TTL);

/** E-mail verificado da sessão atual, ou null. É a ÚNICA fonte do ID consultado. */
export async function emailDaSessao() {
  const jar = await cookies();
  const s = lerToken(jar.get(COOKIE)?.value, 'sessao');
  return s?.email ?? null;
}

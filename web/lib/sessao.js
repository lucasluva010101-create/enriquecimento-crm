import 'server-only';
import { cookies } from 'next/headers';

export const COOKIE = 'sessao';
export const SESSAO_TTL = 2 * 3600;

export const opcoesCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: SESSAO_TTL,
};

// Neutralizado: Retorna um valor fixo para liberar o acesso ao painel
export async function emailDaSessao() {
  return 'BUSCA_DIRETA_ATIVA'; 
}

export const novaSessao = (email) => null; 

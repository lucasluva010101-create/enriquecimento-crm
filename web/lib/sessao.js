// Login único de administrador. Sem banco: usuário e hash da senha vêm do ambiente
// (ADMIN_USER, ADMIN_PASSWORD_HASH) e a sessão é um token assinado com SESSION_SECRET.
import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash, scryptSync, timingSafeEqual } from 'node:crypto';
import { criarToken, lerToken } from './token';

export const COOKIE = 'sessao_admin';
export const SESSAO_TTL = 8 * 3600; // 8 h

export const opcoesCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: SESSAO_TTL,
};

const sha256 = (s) => createHash('sha256').update(String(s)).digest();

// Trocar a senha (novo ADMIN_PASSWORD_HASH) derruba todas as sessões abertas.
const versaoSenha = () => sha256(process.env.ADMIN_PASSWORD_HASH || '').toString('base64url').slice(0, 16);

export const novaSessao = (usuario) => criarToken({ uso: 'admin', usuario, v: versaoSenha() }, SESSAO_TTL);

/** Usuário admin da sessão atual, ou null. */
export async function adminDaSessao() {
  const jar = await cookies();
  const s = lerToken(jar.get(COOKIE)?.value, 'admin');
  if (!s || s.usuario !== process.env.ADMIN_USER || s.v !== versaoSenha()) return null;
  return s.usuario;
}

/** Use no topo de TODA página ou rota protegida. É esta checagem (não o proxy) que protege os dados. */
export async function exigirAdmin() {
  const usuario = await adminDaSessao();
  if (!usuario) redirect('/login');
  return usuario;
}

// Formato do hash: scrypt:<salt base64url>:<hash base64url> (gere com `npm run hash-senha`).
const SCRYPT = { N: 16384, r: 8, p: 1 };

export function credenciaisValidas(usuario, senha) {
  const u = process.env.ADMIN_USER;
  const partes = (process.env.ADMIN_PASSWORD_HASH || '').split(':');
  if (!u || partes.length !== 3 || partes[0] !== 'scrypt') return false;
  if (typeof usuario !== 'string' || typeof senha !== 'string' || senha.length > 200) return false;

  // Sempre calcula o scrypt (mesmo com usuário errado) para não vazar pelo tempo de resposta.
  const calculado = scryptSync(senha, Buffer.from(partes[1], 'base64url'), 64, SCRYPT);
  const esperado = Buffer.from(partes[2], 'base64url');
  const senhaOk = esperado.length === calculado.length && timingSafeEqual(calculado, esperado);
  const usuarioOk = timingSafeEqual(sha256(usuario.trim()), sha256(u));
  return senhaOk && usuarioOk;
}

// Tokens assinados (HMAC-SHA256) sem banco: link de acesso (15 min) e sessão (2 h).
// O campo `uso` impede que um link vire sessão (ou o contrário).
import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET ausente ou curto (mín. 32 caracteres)');
  return s;
}

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const sign = (data) => createHmac('sha256', secret()).update(data).digest('base64url');

export function criarToken(payload, ttlSegundos) {
  const corpo = b64(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSegundos }));
  return `${corpo}.${sign(corpo)}`;
}

/** @returns {null | Record<string, any>} */
export function lerToken(token, usoEsperado) {
  if (typeof token !== 'string' || token.length > 2000) return null;
  const [corpo, assinatura] = token.split('.');
  if (!corpo || !assinatura) return null;
  const esperado = Buffer.from(sign(corpo));
  const recebido = Buffer.from(assinatura);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return null;
  let p;
  try {
    p = JSON.parse(Buffer.from(corpo, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (p.uso !== usoEsperado || typeof p.exp !== 'number' || p.exp < Date.now() / 1000) return null;
  return p;
}

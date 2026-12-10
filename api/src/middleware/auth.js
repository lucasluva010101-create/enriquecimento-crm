// Autenticação servidor-a-servidor: o front (rota de API do Next, no servidor) manda `x-api-key`.
// A chave NUNCA vai para o navegador.
import { createHash, timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';

const digest = (s) => createHash('sha256').update(String(s)).digest();
const allowed = config.apiKeys.map(digest);

export function requireApiKey(req, res, next) {
  if (allowed.length === 0) {
    // Só acontece fora de produção (config.js derruba o processo em produção sem chave).
    return next();
  }
  const got = req.get('x-api-key');
  if (!got) return res.status(401).json({ ok: false, erro: 'x-api-key ausente' });
  const g = digest(got);
  const ok = allowed.some((a) => timingSafeEqual(a, g));
  if (!ok) return res.status(401).json({ ok: false, erro: 'x-api-key inválida' });
  next();
}

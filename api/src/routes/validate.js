// POST /api/validate  { "id": "...", "semCache"?: true }
import { createHash } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { TtlCache } from '../lib/cache.js';
import { mask } from '../lib/http.js';
import { orchestrate } from '../services/orchestrate.js';

const router = Router();
const cache = new TtlCache({ max: config.cacheMax, ttlMs: config.cacheTtlMs });
// Mesmo ID pedido 2x enquanto a 1ª ainda roda → as duas esperam a mesma execução (não paga as APIs 2x).
const inFlight = new Map();

const Body = z.object({
  id: z.string().trim().min(3, 'id muito curto').max(120, 'id muito longo'),
  semCache: z.boolean().optional(),
});

router.post('/validate', async (req, res, next) => {
  try {
    const parsed = Body.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, erro: parsed.error.issues[0]?.message || 'corpo inválido' });
    }
    const { id, semCache } = parsed.data;
    const key = createHash('sha256').update(id).digest('hex');

    if (!semCache) {
      const hit = cache.get(key);
      if (hit) return res.json({ ...hit, cache: true });
    }

    let run = inFlight.get(key);
    if (!run) {
      run = orchestrate(id).finally(() => inFlight.delete(key));
      inFlight.set(key, run);
    }
    const result = await run;

    console.log(JSON.stringify({
      evt: 'validate', id: mask(id), ms: result.duracaoMs, parcial: result.parcial,
      fontes: Object.fromEntries(Object.entries(result.fontes).map(([k, v]) => [k, v.status])),
    }));

    // Só guarda resultado completo: um timeout não fica congelado no cache por 24h.
    if (result.ok && !result.parcial) cache.set(key, result);

    const status = result.ok ? 200 : result.fontes.validacao.status === 'nao_encontrado' ? 404 : 502;
    res.status(status).json({ ...result, cache: false });
  } catch (err) {
    next(err);
  }
});

export default router;

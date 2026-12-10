// Configuração central. Tudo vem do ambiente (Railway → Variables). Nada de chave no código.
const env = process.env;

const isProd = env.NODE_ENV === 'production';

const apiKeys = (env.API_KEYS || '').split(',').map((k) => k.trim()).filter(Boolean);

// Fail-closed: em produção a API não sobe sem chave de acesso.
if (isProd && apiKeys.length === 0) {
  console.error('[config] API_KEYS vazio em produção — recusando subir.');
  process.exit(1);
}
if (apiKeys.some((k) => k.length < 32)) {
  console.error('[config] Cada chave em API_KEYS precisa ter 32+ caracteres.');
  process.exit(1);
}

const num = (v, d) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);

export const config = {
  isProd,
  port: num(env.PORT, 4460),
  apiKeys,
  corsOrigins: (env.CORS_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean),
  cacheTtlMs: num(env.CACHE_TTL_HOURS, 24) * 3600_000,
  cacheMax: num(env.CACHE_MAX, 2000),
  rateLimitPerMin: num(env.RATE_LIMIT_PER_MIN, 60),

  // Prazo total da rota. Passou disso, devolve o que já chegou e cancela o resto.
  deadlineMs: num(env.VALIDATE_DEADLINE_MS, 15000),

  // 1) API de validação (dados básicos + foto)
  validacao: {
    url: env.API_VALIDACAO_URL || '', // aceita {id} na URL → GET; sem {id} → POST {"id": ...}
    key: env.API_VALIDACAO_KEY || '',
    authHeader: env.API_VALIDACAO_AUTH_HEADER || 'Authorization', // ex.: x-api-key
    authScheme: env.API_VALIDACAO_AUTH_SCHEME ?? 'Bearer', // vazio = manda só a chave
    timeoutMs: num(env.API_VALIDACAO_TIMEOUT_MS, 8000),
  },

  // 2) Google Places API (New)
  places: {
    key: env.GOOGLE_PLACES_API_KEY || '',
    radiusM: Math.min(num(env.PLACES_RADIUS_M, 1000), 5000),
    maxResults: Math.min(num(env.PLACES_MAX_RESULTS, 10), 20),
    includedTypes: (env.PLACES_TYPES || '').split(',').map((t) => t.trim()).filter(Boolean),
    timeoutMs: num(env.PLACES_TIMEOUT_MS, 6000),
  },

  // 3) OpenAI
  openai: {
    key: env.OPENAI_API_KEY || '',
    baseUrl: (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    model: env.OPENAI_MODEL || 'gpt-4o-mini',
    timeoutMs: num(env.OPENAI_TIMEOUT_MS, 12000),
  },

  // Coordenadas são arredondadas antes de ir ao Google e ao front (2 casas ≈ 1,1 km).
  coordDecimals: Math.min(num(env.COORD_DECIMALS, 2), 3),
};

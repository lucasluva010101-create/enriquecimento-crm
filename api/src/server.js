import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { requireApiKey } from './middleware/auth.js';
import validateRouter from './routes/validate.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1); // Railway fica atrás de 1 proxy → IP real para o rate limit
app.use(helmet());
app.use(
  cors({
    // Sem CORS_ORIGINS, nenhum navegador é aceito (o normal é o Next chamar daqui pelo servidor).
    origin: (origin, cb) => cb(null, !origin || config.corsOrigins.includes(origin)),
    methods: ['GET', 'POST'],
    allowedHeaders: ['content-type', 'x-api-key'],
  }),
);
app.use(express.json({ limit: '10kb' }));

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    fontes: {
      validacao: Boolean(config.validacao.url),
      places: Boolean(config.places.key),
      claude: Boolean(config.claude.key),
    },
  });
});

app.use(
  '/api',
  rateLimit({ windowMs: 60_000, limit: config.rateLimitPerMin, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { ok: false, erro: 'muitas requisições, tente em 1 minuto' } }),
  requireApiKey,
  validateRouter,
);

app.use((_req, res) => res.status(404).json({ ok: false, erro: 'rota não encontrada' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ ok: false, erro: 'JSON inválido' });
  if (err.type === 'entity.too.large') return res.status(413).json({ ok: false, erro: 'corpo grande demais' });
  console.error('[erro]', err.message);
  res.status(500).json({ ok: false, erro: 'erro interno' });
});

const PORT = process.env.PORT || config.port || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[api] ouvindo na porta ${PORT} (${config.isProd ? 'produção' : 'dev'})`);
  if (!config.apiKeys.length) console.warn('[api] ATENÇÃO: sem API_KEYS — rotas abertas (só em dev).');
});

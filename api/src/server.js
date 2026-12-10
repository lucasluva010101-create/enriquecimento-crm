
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
      openai: Boolean(config.openai.key),
    },
  });
});

app.use('/api', requireApiKey, validateRouter);

const PORT = config.port || process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

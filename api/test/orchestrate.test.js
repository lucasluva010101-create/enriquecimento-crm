// Testa a orquestração com APIs falsas de alta latência (sem rede, sem chave).
//   npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orchestrate } from '../src/services/orchestrate.js';

const baseConfig = { deadlineMs: 3000, places: { key: 'x' }, claude: { key: 'x' } };

// Promessa que resolve após `ms`, mas respeita o sinal (como o fetch faz).
const delay = (ms, value, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => resolve(value), ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(Object.assign(new Error('abortado'), { name: 'AbortError', timeout: true }));
    });
  });

const LEAD = {
  nome: 'Empresa Teste', foto: 'https://exemplo.com/foto.jpg', enderecoTexto: 'Av. Paulista, 1000, São Paulo',
  coordenadas: { lat: -23.5631, lng: -46.6544 },
};

test('Places e Claude rodam em paralelo depois da validação', async () => {
  const inicio = {};
  const deps = {
    validacao: (_id, { signal }) => delay(300, { lead: LEAD, bruto: { origem: 'fake' } }, signal),
    places: (_l, { signal }) => ((inicio.places = Date.now()), delay(500, { lat: -23.56, lng: -46.65, pontosProximos: [] }, signal)),
    claude: (_l, { signal }) => ((inicio.claude = Date.now()), delay(500, { nivelRisco: 'baixo', resumo: 'ok' }, signal)),
  };
  const r = await orchestrate('12345678000190', { deps, config: baseConfig });

  assert.equal(r.ok, true);
  assert.equal(r.parcial, false);
  assert.equal(r.foto, LEAD.foto);
  assert.equal(r.risco.nivelRisco, 'baixo');
  assert.equal(r.localizacao.lat, -23.56);
  assert.ok(Math.abs(inicio.places - inicio.claude) < 50, 'Places e Claude começaram juntos');
  // sequencial daria ~1300ms; paralelo ≈ 300 + 500
  assert.ok(r.duracaoMs < 1000, `levou ${r.duracaoMs}ms`);
  assert.equal(r.lead.foto, undefined, 'foto não duplica dentro de lead');
  assert.equal(r.lead.coordenadas, undefined, 'coordenadas exatas não vazam');
});

test('prazo global corta a API lenta e devolve o resto (parcial)', async () => {
  const deps = {
    validacao: (_id, { signal }) => delay(100, { lead: LEAD, bruto: {} }, signal),
    places: (_l, { signal }) => delay(200, { lat: 1, lng: 2, pontosProximos: [] }, signal),
    claude: () => new Promise(() => {}), // trava para sempre e ignora o sinal
  };
  const r = await orchestrate('abc123', { deps, config: { ...baseConfig, deadlineMs: 600 } });

  assert.equal(r.ok, true);
  assert.equal(r.parcial, true);
  assert.equal(r.fontes.places.status, 'ok');
  assert.equal(r.fontes.claude.status, 'tempo_esgotado');
  assert.equal(r.risco, null);
  assert.ok(r.duracaoMs < 800, `respeitou o prazo: ${r.duracaoMs}ms`);
});

test('validação fora do ar → as outras são puladas e o formato continua igual', async () => {
  const deps = {
    validacao: async () => { throw Object.assign(new Error('x'), { notFound: false }); },
    places: async () => assert.fail('não deveria chamar'),
    claude: async () => assert.fail('não deveria chamar'),
  };
  const r = await orchestrate('abc123', { deps, config: baseConfig });

  assert.equal(r.ok, false);
  assert.equal(r.fontes.validacao.status, 'erro');
  assert.equal(r.fontes.places.status, 'pulado');
  assert.equal(r.fontes.claude.status, 'pulado');
  for (const k of ['foto', 'lead', 'localizacao', 'risco', 'fontes', 'dadosValidacao']) assert.ok(k in r, `chave ${k}`);
});

test('sem chave do Google/Claude → pulado com motivo, sem erro', async () => {
  const deps = { validacao: async () => ({ lead: LEAD, bruto: {} }), places: assert.fail, claude: assert.fail };
  const r = await orchestrate('abc123', { deps, config: { deadlineMs: 1000, places: { key: '' }, claude: { key: '' } } });
  assert.equal(r.ok, true);
  assert.equal(r.parcial, false);
  assert.match(r.fontes.places.motivo, /GOOGLE_PLACES_API_KEY/);
  assert.match(r.fontes.claude.motivo, /CLAUDE_API_KEY/);
});

test('a Claude não recebe foto nem coordenadas', async () => {
  let recebido;
  const deps = {
    validacao: async () => ({ lead: LEAD, bruto: {} }),
    places: async () => null,
    claude: async (l) => ((recebido = l), { nivelRisco: 'medio' }),
  };
  await orchestrate('abc123', { deps, config: baseConfig });
  assert.equal(recebido.foto, undefined);
  assert.equal(recebido.coordenadas, undefined);
  assert.equal(recebido.temFoto, true);
});

import { config as defaultConfig } from '../config.js';
import { step, skip } from '../lib/http.js';
import { callValidacao } from '../providers/validacao.js';
import { locateAndSearch } from '../providers/places.js';
import { summarizeRisk } from '../providers/claude.js';

const defaultDeps = {
  validacao: callValidacao,
  places: locateAndSearch,
  claude: summarizeRisk,
};

export async function orchestrate(id, { deps = defaultDeps, config = defaultConfig } = {}) {
  const t0 = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(
    () => ctrl.abort(new DOMException('prazo global esgotado', 'TimeoutError')),
    config.deadlineMs,
  );
  const { signal } = ctrl;

  try {
    // PASSO 1: Validação Base (Obrigatória para pegar o lead e o CEP)
    const validacao = await step('validacao', () => deps.validacao(id, { signal }), signal);
    const lead = validacao.value?.lead ?? null;

    if (!lead) {
      return { ok: false, id, fontes: { validacao: { status: 'nao_encontrado' } }, duracaoMs: Date.now() - t0 };
    }

    // PASSO 2: Ataque Simultâneo (Dossiê Completo)
    // Disparamos Google, Claude e todas as rotas de impacto da Hexys ao mesmo tempo
    const [places, risco, extras] = await Promise.all([
      step(
        'places',
        async () => {
          if (!config.places.key) return skip('GOOGLE_PLACES_API_KEY não configurada');
          if (!lead.coordenadas && !lead.enderecoTexto) return skip('lead sem endereço');
          return (await deps.places(lead, { signal })) ?? skip('não localizado');
        },
        signal,
      ),
      step(
        'claude',
        async () => {
          if (!config.claude?.key) return skip('CLAUDE_API_KEY não configurada');
          
          // Esperamos os extras terminarem para a IA analisar tudo (opcional, mas melhoraconst { foto, coordenadas, ...dadosParaIa } = lead;
          return deps.claude({ ...dadosParaIa, temFoto: Boolean(foto) }, { signal });
        },
        signal,
      ),
      step(
        'extras',
        async () => {
          const BASE_URL = 'https://api.hexys.dev/v1/consultas';
          const apiKey = config.validacao?.key;
          if (!apiKey) return skip('API_KEY Hexys não configurada');

          const rotas = [
            { key: 'veiculos', url: `${BASE_URL}/veiculos/cpf?cpf=${id}` },
            { key: 'empresas', url: `${BASE_URL}/empresas/cpf?cpf=${id}` },
            { key: 'processos', url: `${BASE_URL}/processos?cpf=${id}` },
            { key: 'score', url: `${BASE_URL}/score?cpf=${id}` },
            { key: 'parentes', url: `${BASE_URL}/parentes?cpf=${id}` },
          ];

          const results = await Promise.allSettled(
            rotas.map(r => fetch(r.url, { headers: { 'Authorization': `Bearer ${apiKey}` } }).then(res => res.json()))
          );

          return results.reduce((acc, res, i) => {
            if (res.status === 'fulfilled') acc[rotas[i].key] = res.value;
            return acc;
          }, {});
        },
        signal,
      ),
    ]);

    const fontes = Object.fromEntries(
      [validacao, places, risco, extras].map(({ name, status, ms, erro, motivo }) => [name, clean({ status, ms, erro, motivo })]),
    );
    const falhas = Object.values(fontes).filter((f) => f.status === 'erro' || f.status === 'tempo_esgotado');

    let leadPublico = { ...lead };
    if (extras.value) {
      leadPublico = { ...leadPublico, ...extras.value };
    }

    const { foto, coordenadas, ...resto } = leadPublico;

    return {
      ok: validacao.status === 'ok',
      parcial: falhas.length > 0,
      id,
      geradoEm: new Date().toISOString(),
      duracaoMs: Date.now() - t0,
      foto: lead?.foto ?? null,
      lead: resto,
      localizacao: places.value ?? null,
      risco: risco.value ?? null,
      fontes,
      dadosValidacao: validacao.value?.bruto ?? null,
    };
  } finally {
    clearTimeout(timer);
    if (!signal.aborted) ctrl.abort();
  }
}

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

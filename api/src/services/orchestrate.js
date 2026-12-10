import { config as defaultConfig } from '../config.js';
import { step, skip } from '../lib/http.js';
import { callValidacao } from '../providers/validacao.js';
import { locateAndSearch } from '../providers/places.js';
import { summarizeRisk as summarizeClaude } from '../providers/claude.js'; // Alterado para Claude

const defaultDeps = {
  validacao: callValidacao,
  places: locateAndSearch,
  openai: summarizeClaude, // Mantemos o nome 'openai' aqui para não quebrar o resto do sistema, mas usamos a função do Claude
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
    const validacao = await step('validacao', () => deps.validacao(id, { signal }), signal);
    const lead = validacao.value?.lead ?? null;

    const [places, risco] = await Promise.all([
      step(
        'places',
        async () => {
          if (!config.places.key) return skip('GOOGLE_PLACES_API_KEY não configurada');
          if (!lead) return skip('validação sem dados');
          if (!lead.coordenadas && !lead.enderecoTexto) return skip('lead sem endereço ou coordenadas');
          return (await deps.places(lead, { signal })) ?? skip('endereço não localizado pelo Google');
        },
        signal,
      ),
      step(
        'openai', // Mantemos a chave como 'openai' para compatibilidade com o front
        async () => {
          if (!process.env.CLAUDE_API_KEY) return skip('CLAUDE_API_KEY não configurada');
          if (!lead) return skip('validação sem dados');
          const { foto, coordenadas, ...dadosParaIa } = lead;
          return deps.openai({ ...dadosParaIa, temFoto: Boolean(foto) }, { signal });
        },
        signal,
      ),
    ]);

    const fontes = Object.fromEntries(
      [validacao, places, risco].map(({ name, status, ms, erro, motivo }) => [name, clean({ status, ms, erro, motivo })]),
    );
    const falhas = Object.values(fontes).filter((f) => f.status === 'erro' || f.status === 'tempo_esgotado');

    let leadPublico = null;
    if (lead) {
      const { foto, coordenadas, ...resto } = lead;
      leadPublico = resto;
    }

    return {
      ok: validacao.status === 'ok',
      parcial: falhas.length > 0,
      id,
      geradoEm: new Date().toISOString(),
      duracaoMs: Date.now() - t0,
      foto: lead?.foto ?? null,
      lead: leadPublico,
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

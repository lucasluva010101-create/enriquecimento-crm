// Orquestração das 3 APIs externas da rota /api/validate.
//
//   t=0 ──► API_VALIDACAO ──┬──► Google Places ──┐
//                           └──► OpenAI ─────────┴──► JSON único
//                  ▲ prazo global (VALIDATE_DEADLINE_MS) cancela o que ainda estiver pendente
//
// Por que não as 3 de uma vez: Places precisa do endereço/coordenadas e a OpenAI precisa dos dados,
// e ambos só existem depois da validação. Disparar tudo junto faria o Places buscar "nada" e a IA
// resumir só o ID. O ganho real está em rodar Places e OpenAI EM PARALELO assim que a validação chega:
// tempo total ≈ validação + max(places, openai), em vez de validação + places + openai.
//
// Formato estável: todas as chaves existem sempre (null quando a fonte não respondeu), não importa
// qual fonte falhou — o front não precisa de if para cada combinação.
import { config as defaultConfig } from '../config.js';
import { step, skip } from '../lib/http.js';
import { callValidacao } from '../providers/validacao.js';
import { locateAndSearch } from '../providers/places.js';
import { summarizeRisk } from '../providers/openai.js';

const defaultDeps = {
  validacao: callValidacao,
  places: locateAndSearch,
  openai: summarizeRisk,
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
    // ── Fase 1: validação (é dela que as outras duas dependem)
    const validacao = await step('validacao', () => deps.validacao(id, { signal }), signal);
    const lead = validacao.value?.lead ?? null;

    // ── Fase 2: Places e OpenAI ao mesmo tempo. Promise.all é seguro aqui porque step() nunca rejeita.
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
        'openai',
        async () => {
          if (!config.openai.key) return skip('OPENAI_API_KEY não configurada');
          if (!lead) return skip('validação sem dados');
          // Minimização: a IA não recebe foto nem coordenadas, só o que importa para o risco.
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
      foto: lead?.foto ?? null, // URL https ou data:image (validada em providers/validacao.js)
      lead: leadPublico,
      localizacao: places.value ?? null, // { lat, lng (aprox.), enderecoGoogle, mapsUrl, pontosProximos[] }
      risco: risco.value ?? null, // { nivelRisco, pontuacao, resumo, sinais[], recomendacao, ... }
      fontes,
      dadosValidacao: validacao.value?.bruto ?? null,
    };
  } finally {
    clearTimeout(timer);
    if (!signal.aborted) ctrl.abort(); // garante que nada fique pendurado depois da resposta
  }
}

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

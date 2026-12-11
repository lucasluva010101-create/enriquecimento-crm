import { config as defaultConfig } from '../config.js';
import { step, skip } from '../lib/http.js';
import { callValidacao } from '../providers/validacao.js';
import { locateAndSearch } from '../providers/places.js';
import { summarizeRisk } from '../providers/claude.js';

const defaultDeps = { validacao: callValidacao, places: locateAndSearch, claude: summarizeRisk };
export async function orchestrate(id, { deps = defaultDeps, config = defaultConfig } = {}) {
  const t0 = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new DOMException('prazo global esgotado', 'TimeoutError')), config.deadlineMs);
  const { signal } = ctrl;
  try {
    const validacao = await step('validacao', () => deps.validacao(id, { signal }), signal);
    const lead = validacao.value?.lead ?? null;
    const bruto = validacao.value?.bruto ?? null;
    if (!lead || !lead.nome) {
      return {
        ok: false,
        id,
        fontes: {
          validacao: validacao.status === 'ok'
            ? { status: 'nao_encontrado', ms: validacao.ms }
            : clean({ status: validacao.status, ms: validacao.ms, erro: validacao.erro }),
        },
        duracaoMs: Date.now() - t0,
      };
    }
    const extras = {
      score: bruto?.serasa_completo?.score ?? null,
      empresas: bruto?.empresas ?? bruto?.empresas_vinculadas ?? [],
      veiculos: bruto?.vehicles_proprietario?.list ?? bruto?.detran_vehicles ?? [],
      parentes: bruto?.serasa_completo?.parentes ?? [],
      cnh: bruto?.cnh ?? null,
    };
    const [places, risco] = await Promise.all([
      step('places', async () => {
        if (!config.places.key) return skip('GOOGLE_PLACES_API_KEY não configurada');
        if (!lead.coordenadas && !lead.enderecoTexto) return skip('lead sem endereço');
        return (await deps.places(lead, { signal })) ?? skip('não localizado');
      }, signal),
      step('claude', async () => {
        if (!config.claude?.key) return skip('CLAUDE_API_KEY não configurada');
        const { foto, coordenadas, ...dadosParaIa } = lead;
        return deps.claude({ ...dadosParaIa, ...extras, temFoto: Boolean(foto) }, { signal });
      }, signal),
    ]);
    const fontes = Object.fromEntries(
      [validacao, places, risco].map(({ name, status, ms, erro, motivo }) => [name, clean({ status, ms, erro, motivo })]),
    );
    const falhas = Object.values(fontes).filter((f) => f.status === 'erro' || f.status === 'tempo_esgotado');
    const { foto, coordenadas, ...resto } = { ...lead, ...extras };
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
      dadosValidacao: bruto,
    };
  } finally {
    clearTimeout(timer);
    if (!signal.aborted) ctrl.abort();
  }
}
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

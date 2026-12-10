export class ProviderError extends Error {
  constructor(message, { status, notFound = false, timeout = false } = {}) {
    super(message);
    this.status = status;
    this.notFound = notFound;
    this.timeout = timeout;
  }
}

/**
 * fetch JSON com timeout próprio + sinal externo (prazo global da requisição).
 * Só chama URLs vindas do ambiente/código, nunca do usuário (sem SSRF).
 */
export async function requestJson(url, { method = 'GET', headers = {}, body, timeoutMs = 6000, signal } = {}) {
  const signals = [AbortSignal.timeout(timeoutMs)];
  if (signal) signals.push(signal);

  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        accept: 'application/json',
        'user-agent': 'enriquecimento-crm/1.0',
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.any(signals),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError' || signal?.aborted) {
      throw new ProviderError('tempo esgotado', { timeout: true });
    }
    throw new ProviderError('falha de rede');
  }
  if (res.status === 404) throw new ProviderError('não encontrado', { status: 404, notFound: true });
  if (!res.ok) throw new ProviderError(`HTTP ${res.status}`, { status: res.status });
  try {
    return await res.json();
  } catch {
    throw new ProviderError('resposta não é JSON');
  }
}

// Mascara identificadores para log (LGPD: log sem dado pessoal em claro).
export function mask(value = '') {
  const s = String(value);
  if (s.includes('@')) {
    const [u, d] = s.split('@');
    return `${u.slice(0, 2)}***@${d}`;
  }
  if (s.length <= 4) return '***';
  return `${s.slice(0, 3)}***${s.slice(-2)}`;
}

function abortPromise(signal) {
  return new Promise((_, reject) => {
    const fail = () => reject(new ProviderError('tempo esgotado (prazo global)', { timeout: true }));
    if (signal.aborted) fail();
    else signal.addEventListener('abort', fail, { once: true });
  });
}

const SKIP = Symbol('skip');
// Devolva skip('motivo') de dentro de uma etapa para marcá-la como "pulado" (ex.: chave não configurada).
export const skip = (motivo) => ({ [SKIP]: true, motivo });

/**
 * Roda uma etapa medindo o tempo. Nunca rejeita: devolve { status, ms, value, erro|motivo }.
 * Assim uma API lenta ou fora do ar não derruba a resposta inteira.
 */
export async function step(name, fn, signal) {
  const t0 = Date.now();
  try {
    // Corrida contra o prazo global: mesmo um provedor que ignore o sinal não segura a resposta.
    const value = await (signal ? Promise.race([fn(), abortPromise(signal)]) : fn());
    if (value && value[SKIP]) return { name, status: 'pulado', ms: 0, motivo: value.motivo, value: null };
    return { name, status: 'ok', ms: Date.now() - t0, value };
  } catch (err) {
    const status = err.timeout ? 'tempo_esgotado' : err.notFound ? 'nao_encontrado' : 'erro';
    return { name, status, ms: Date.now() - t0, erro: err instanceof ProviderError ? err.message : 'erro interno', value: null };
  }
}

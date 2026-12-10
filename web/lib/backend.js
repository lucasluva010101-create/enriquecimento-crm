import 'server-only';

// Chama a API do Railway pelo servidor. A chave nunca vai para o navegador.
export async function consultarTitular(email) {
  const { BACKEND_URL, BACKEND_API_KEY } = process.env;
  if (!BACKEND_URL || !BACKEND_API_KEY) return { ok: false, erro: 'back-end não configurado' };
  try {
    const r = await fetch(`${BACKEND_URL.replace(/\/$/, '')}/api/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': BACKEND_API_KEY },
      body: JSON.stringify({ id: email }),
      signal: AbortSignal.timeout(25_000),
      cache: 'no-store',
    });
    const data = await r.json();
    return { ...data, httpStatus: r.status };
  } catch {
    return { ok: false, erro: 'não conseguimos falar com o serviço de verificação agora' };
  }
}

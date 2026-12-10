import 'server-only';

// Chama a API do Railway pelo servidor. A chave nunca vai para o navegador.
export async function consultarTitular(id, usuario) {
  const { BACKEND_URL, BACKEND_API_KEY } = process.env;
  if (!BACKEND_URL || !BACKEND_API_KEY) return { ok: false, erro: 'back-end não configurado' };

  // Registro de auditoria (LGPD): quem consultou e quando, com o ID mascarado.
  console.log(JSON.stringify({ evt: 'consulta', usuario, id: mascarar(id), em: new Date().toISOString() }));

  try {
    const r = await fetch(`${BACKEND_URL.replace(/\/$/, '')}/api/validate`, {
      method: 'POST',
      headers: { 
        'content-type': 'application/json', 
        'x-api-key': BACKEND_API_KEY 
      },
      body: JSON.stringify({ id }), 
      signal: AbortSignal.timeout(25_000),
      cache: 'no-store',
    });

    const data = await r.json();
    return { ...data, httpStatus: r.status };
  } catch {
    return { ok: false, erro: 'não conseguimos falar com o serviço de verificação agora' };
  }
}

function mascarar(v) {
  const s = String(v);
  if (s.includes('@')) {
    const [u, d] = s.split('@');
    return `${u.slice(0, 2)}***@${d}`;
  }
  return s.length <= 4 ? '***' : `${s.slice(0, 3)}***${s.slice(-2)}`;
}

// Next.js (App Router) — copie para app/api/validate/route.js no projeto da Vercel.
// O navegador chama /api/validate do PRÓPRIO site; este código, no servidor da Vercel,
// chama o Railway com a chave secreta. A chave nunca chega ao navegador.
//
// Variáveis na Vercel (Settings → Environment Variables):
//   BACKEND_URL      = https://enriquecimento-crm-production.up.railway.app
//   BACKEND_API_KEY  = a mesma string que está em API_KEYS no Railway
//
// ⚠️ Proteja esta rota com o login do seu painel (ver verificarSessao abaixo):
//    sem isso, qualquer pessoa na internet usaria suas cotas de Google/OpenAI pelo seu site.

export const runtime = 'nodejs';
export const maxDuration = 30; // a API tem prazo de 15 s; folga para a rede

export async function POST(req) {
  // const usuario = await verificarSessao(req);           // ← ligue no seu sistema de login
  // if (!usuario) return Response.json({ ok: false, erro: 'não autenticado' }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, erro: 'JSON inválido' }, { status: 400 });
  }
  const id = typeof body?.id === 'string' ? body.id.trim() : '';
  if (id.length < 3 || id.length > 120) {
    return Response.json({ ok: false, erro: 'id inválido' }, { status: 400 });
  }

  const { BACKEND_URL, BACKEND_API_KEY } = process.env;
  if (!BACKEND_URL || !BACKEND_API_KEY) {
    return Response.json({ ok: false, erro: 'back-end não configurado' }, { status: 500 });
  }

  try {
    const r = await fetch(`${BACKEND_URL.replace(/\/$/, '')}/api/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': BACKEND_API_KEY },
      body: JSON.stringify({ id, semCache: body?.semCache === true }),
      signal: AbortSignal.timeout(25_000),
      cache: 'no-store',
    });
    const data = await r.json();
    return Response.json(data, { status: r.status });
  } catch {
    return Response.json({ ok: false, erro: 'back-end indisponível' }, { status: 502 });
  }
}

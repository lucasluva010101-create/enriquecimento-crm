// POST /api/acesso { email } → envia o link de acesso para o próprio e-mail.
// A resposta é sempre igual (não revela se o e-mail tem dados).
import { criarToken } from '@/lib/token';
import { enviarLinkDeAcesso } from '@/lib/email';

export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

// Limite simples em memória (por instância): 3 envios por e-mail e 10 por IP a cada 15 min.
// Em produção com tráfego, troque por Upstash/Redis.
const janela = 15 * 60_000;
const contagem = new Map();
function excedeu(chave, max) {
  const agora = Date.now();
  const lista = (contagem.get(chave) || []).filter((t) => agora - t < janela);
  lista.push(agora);
  contagem.set(chave, lista);
  if (contagem.size > 5000) contagem.delete(contagem.keys().next().value);
  return lista.length > max;
}

function baseUrl() {
  // Nunca usa o Host da requisição: um Host forjado mandaria o link para o domínio de um atacante.
  const u = process.env.APP_URL;
  if (u) return u.replace(/\/$/, '');
  if (process.env.NODE_ENV === 'production') throw new Error('APP_URL não configurada');
  return 'http://localhost:4465';
}

export async function POST(req) {
  let email;
  try {
    email = String((await req.json())?.email || '').trim().toLowerCase();
  } catch {
    return Response.json({ ok: false, erro: 'pedido inválido' }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) return Response.json({ ok: false, erro: 'e-mail inválido' }, { status: 400 });

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  if (excedeu(`ip:${ip}`, 10) || excedeu(`em:${email}`, 3)) {
    return Response.json({ ok: false, erro: 'muitas tentativas; aguarde 15 minutos' }, { status: 429 });
  }

  try {
    const t = criarToken({ uso: 'link', email }, 15 * 60);
    await enviarLinkDeAcesso(email, `${baseUrl()}/entrar?t=${encodeURIComponent(t)}`);
  } catch (err) {
    console.error('[acesso]', err.message);
    return Response.json({ ok: false, erro: 'não conseguimos enviar agora; tente em instantes' }, { status: 502 });
  }
  return Response.json({ ok: true });
}

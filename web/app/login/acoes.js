'use server';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, credenciaisValidas, novaSessao, opcoesCookie } from '@/lib/sessao';

// Limite de tentativas em memória (por instância): 5 erros por IP a cada 15 min.
// Na Vercel cada instância tem a sua contagem; para algo mais forte, use Upstash/Redis.
const JANELA = 15 * 60_000;
const MAX_ERROS = 5;
const erros = new Map();

function bloqueado(ip) {
  const agora = Date.now();
  const lista = (erros.get(ip) || []).filter((t) => agora - t < JANELA);
  erros.set(ip, lista);
  return lista.length >= MAX_ERROS;
}

function registrarErro(ip) {
  erros.set(ip, [...(erros.get(ip) || []), Date.now()]);
  if (erros.size > 5000) erros.delete(erros.keys().next().value);
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export async function entrar(_estado, formData) {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  if (bloqueado(ip)) return { erro: 'Muitas tentativas. Aguarde 15 minutos.' };

  const usuario = String(formData.get('usuario') || '');
  const senha = String(formData.get('senha') || '');

  if (!credenciaisValidas(usuario, senha)) {
    registrarErro(ip);
    console.warn(JSON.stringify({ evt: 'login_falhou', ip }));
    await espera(600);
    return { erro: 'Usuário ou senha incorretos.' };
  }

  const jar = await cookies();
  jar.set(COOKIE, novaSessao(usuario.trim()), opcoesCookie);
  erros.delete(ip);
  console.log(JSON.stringify({ evt: 'login_ok', ip }));
  redirect('/');
}

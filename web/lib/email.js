import 'server-only';

// Envia o link de acesso pela Resend. Sem RESEND_API_KEY (só em dev), mostra o link no terminal.
export async function enviarLinkDeAcesso(email, link) {
  const { RESEND_API_KEY, RESEND_FROM } = process.env;
  const marca = process.env.NEXT_PUBLIC_MARCA || 'Sentinela ID';

  if (!RESEND_API_KEY) {
    if (process.env.NODE_ENV === 'production') throw new Error('RESEND_API_KEY não configurada');
    console.log(`\n[dev] link de acesso para ${email}:\n${link}\n`);
    return;
  }

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#0f172a">
    <h2 style="margin:0 0 12px">${marca}</h2>
    <p>Recebemos um pedido para verificar a segurança dos dados ligados a este e-mail.</p>
    <p><a href="${link}" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Abrir meu relatório</a></p>
    <p style="font-size:13px;color:#64748b">O link vale por 15 minutos. Se não foi você, ignore este e-mail: ninguém acessa seus dados sem clicar nele.</p>
  </div>`;

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: RESEND_FROM, to: [email], subject: `Seu acesso ao ${marca}`, html }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Resend HTTP ${r.status}`);
}

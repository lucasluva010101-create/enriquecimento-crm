'use client';
import { useState } from 'react';

export default function FormAcesso() {
  const [estado, setEstado] = useState({ tipo: 'livre' });

  async function enviar(e) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get('email');
    setEstado({ tipo: 'enviando' });
    try {
      const r = await fetch('/api/acesso', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const d = await r.json();
      setEstado(d.ok ? { tipo: 'ok', email } : { tipo: 'erro', msg: d.erro || 'Não foi possível enviar.' });
    } catch {
      setEstado({ tipo: 'erro', msg: 'Sem conexão. Tente de novo.' });
    }
  }

  return (
    <form onSubmit={enviar}>
      <input className="campo" type="email" name="email" required autoComplete="email" placeholder="voce@email.com" aria-label="Seu e-mail" />
      <button className="btn-primario" disabled={estado.tipo === 'enviando'}>
        {estado.tipo === 'enviando' ? 'Enviando…' : 'Receber link de acesso'}
      </button>
      {estado.tipo === 'ok' && (
        <div className="aviso ok">Pronto! Abra o e-mail enviado para <b>{estado.email}</b> e clique em “Abrir meu relatório”.</div>
      )}
      {estado.tipo === 'erro' && <div className="aviso erro">{estado.msg}</div>}
      <p className="miudo">Ao continuar, você autoriza a consulta dos dados ligados ao seu próprio e-mail para fins de prevenção a fraude (LGPD, art. 7º, I).</p>
    </form>
  );
}

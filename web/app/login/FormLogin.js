'use client';
import { useActionState } from 'react';
import { entrar } from './acoes';

export default function FormLogin() {
  const [estado, acao, enviando] = useActionState(entrar, undefined);

  return (
    <form action={acao}>
      <input className="campo" name="usuario" type="text" required autoComplete="username" placeholder="Usuário" aria-label="Usuário" />
      <input className="campo" name="senha" type="password" required autoComplete="current-password" placeholder="Senha" aria-label="Senha" style={{ marginTop: 10 }} />
      <button className="btn-primario" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      {estado?.erro && <div className="aviso erro">{estado.erro}</div>}
    </form>
  );
}

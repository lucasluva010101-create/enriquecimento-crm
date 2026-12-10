'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function FormAcesso() {
  const [estado, setEstado] = useState({ tipo: 'livre' });
  const router = useRouter();

  async function enviar(e) {
    e.preventDefault();
    const id = new FormData(e.currentTarget).get('email'); // Pegamos o valor do input
    setEstado({ tipo: 'enviando' });
    
    try {
      // Não precisamos mais de API de acesso, vamos direto para o painel com o ID
      router.push(`/painel?id=${encodeURIComponent(id)}`);
    } catch {
      setEstado({ tipo: 'erro', msg: 'Erro ao redirecionar. Tente de novo.' });
    }
  }

  return (
    <form onSubmit={enviar}>
      <input 
        className="campo" 
        type="text" 
        name="email" 
        required 
        placeholder="CPF, E-mail ou ID" 
        aria-label="Identificador do titular" 
      />
      <button className="btn-primario" disabled={estado.tipo === 'enviando'}>
        {estado.tipo === 'enviando' ? 'Consultando…' : 'Consultar Dados'}
      </button>
      {estado.tipo === 'erro' && <div className="aviso erro">{estado.msg}</div>}
      <p className="miudo">Ao continuar, você autoriza a consulta dos dados para fins de prevenção a fraude (LGPD, art. 7º, I).</p>
    </form>
  );
}

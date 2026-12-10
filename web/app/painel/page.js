import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { exigirAdmin } from '@/lib/sessao';
import { consultarTitular } from '@/lib/backend';
import { DEMOS, demoLigado } from '@/lib/demo';
import Topo from '../componentes/Topo';
import Dashboard from '../componentes/Dashboard';
import { Carregando } from './cards';

export const dynamic = 'force-dynamic';

export default async function Painel({ searchParams }) {
  // Checagem no servidor: sem sessão de admin, nada abaixo roda.
  const usuario = await exigirAdmin();

  const params = await searchParams;
  const dadosDemo = demoLigado() && typeof params.demo === 'string' ? DEMOS[params.demo] : null;
  const id = typeof params.id === 'string' ? params.id.trim() : '';

  if (!dadosDemo && (id.length < 3 || id.length > 120)) redirect('/');
  const rotulo = dadosDemo ? 'cadastro fictício' : id;

  return (
    <>
      <Topo usuario={usuario} />
      <main className="painel">
        <div className="painel-cab">
          <div>
            <h1>Relatório de exposição de identidade</h1>
            <p>Análise das informações ligadas a <b>{rotulo}</b>{dadosDemo && ' · modo demonstração (dados fictícios)'}</p>
          </div>
          <a className="btn-sair" href="/">Nova consulta</a>
        </div>
        <Suspense fallback={<Carregando />}>
          <Relatorio id={id} dadosDemo={dadosDemo} usuario={usuario} />
        </Suspense>
      </main>
    </>
  );
}

async function Relatorio({ id, dadosDemo, usuario }) {
  const dados = dadosDemo ?? (await consultarTitular(id, usuario));
  return <Dashboard dados={dados} assinante />;
}

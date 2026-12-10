import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { emailDaSessao } from '@/lib/sessao';
import { consultarTitular } from '@/lib/backend';
import { DEMOS, demoLigado } from '@/lib/demo';
import Topo from '../componentes/Topo';
import Dashboard from '../componentes/Dashboard';
import { Carregando } from './cards';

export const dynamic = 'force-dynamic';

export default async function Painel({ searchParams }) {
  const params = await searchParams;
  const demo = params.demo;
  const id = params.id;
  const dadosDemo = demoLigado() && demo ? DEMOS[demo] : null;

  // Se for busca direta por ID, usamos o ID. Se não, usamos a sessão.
  const identificador = id || (await emailDaSessao());
  
  if (!identificador) redirect('/');

  return (
    <>
      <Topo email={identificador} />
      <main className="painel">
        <div className="painel-cab">
          <div>
            <h1>Relatório de exposição de identidade</h1>
            <p>Análise das informações ligadas a <b>{identificador}</b>{dadosDemo && ' · modo demonstração (dados fictícios)'}</p>
          </div>
        </div>
        <Suspense fallback={<Carregando />}>
          <Relatorio id={identificador} dadosDemo={dadosDemo} />
        </Suspense>
      </main>
    </>
  );
}

async function Relatorio({ id, dadosDemo }) {
  // Agora ele busca pelo ID real enviado na URL, não mais pelo e-mail fixo da sessão
  const dados = dadosDemo ?? (await consultarTitular(id));
  
  return <Dashboard dados={dados} assinante={false} />;
}

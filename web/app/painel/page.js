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
  const { demo } = await searchParams;
  const dadosDemo = demoLigado() && demo ? DEMOS[demo] : null;

  const email = dadosDemo ? 'titular@exemplo.test' : await emailDaSessao();
  if (!email) redirect('/');

  return (
    <>
      <Topo email={email} />
      <main className="painel">
        <div className="painel-cab">
          <div>
            <h1>Relatório de exposição de identidade</h1>
            <p>Análise das informações ligadas a <b>{email}</b>{dadosDemo && ' · modo demonstração (dados fictícios)'}</p>
          </div>
        </div>
        <Suspense fallback={<Carregando />}>
          <Relatorio email={email} dadosDemo={dadosDemo} />
        </Suspense>
      </main>
    </>
  );
}

// A consulta usa SEMPRE o e-mail da sessão verificada; não existe ID vindo do navegador.
async function Relatorio({ email, dadosDemo }) {
  const dados = dadosDemo ?? (await consultarTitular(email));
  // Fase 2: `assinante` virá do servidor (pagamento confirmado por webhook). Nunca do navegador.
  return <Dashboard dados={dados} assinante={false} />;
}

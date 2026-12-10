import Topo from '../componentes/Topo';
import { emailDaSessao } from '@/lib/sessao';

// Página provisória do plano. Na Fase 2 o botão leva ao checkout próprio (Pix HyperCash)
// e o webhook confirma o pagamento no servidor antes de liberar o relatório.
export default async function Assinar() {
  const email = await emailDaSessao();
  return (
    <>
      <Topo email={email} />
      <main className="painel" style={{ maxWidth: 640 }}>
        <section className="card cta" style={{ gridTemplateColumns: '1fr' }}>
          <div>
            <h3>Plano de proteção de identidade</h3>
            <p>Relatório completo, monitoramento contínuo e alertas por e-mail.</p>
            <p className="miudo">Checkout em configuração. Volte em breve.</p>
          </div>
          <a className="btn-checkout" href={email ? '/painel' : '/'}>Voltar ao relatório</a>
        </section>
      </main>
    </>
  );
}

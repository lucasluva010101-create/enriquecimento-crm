import { redirect } from 'next/navigation';
import { emailDaSessao } from '@/lib/sessao';
import Topo from './componentes/Topo';
import FormAcesso from './componentes/FormAcesso';

export default async function Home({ searchParams }) {

  if (await emailDaSessao()) redirect('/painel');
  const params = await searchParams;
  const erro = params.erro;

  return (
    <>
      <Topo />
      <main className="hero">
        <section>
          <span className="etiqueta">● Verificação de identidade</span>
          <h1>
            Seus dados estão <em>prontos para um golpista</em> usar?
          </h1>
          <p className="lead">
            Cruzamos as informações ligadas ao seu e-mail e mostramos, em segundos, as inconsistências que facilitam
            fraudes no seu nome — e o que fazer para fechar cada brecha.
          </p>
          <ul className="garantias">
            <li><span className="i">✔</span> Só você acessa: o relatório abre por um link enviado ao seu próprio e-mail.</li>
            <li><span className="i">✔</span> Localização sempre aproximada (raio de ~1 km), nunca o endereço exato.</li>
            <li><span className="i">✔</span> Não vendemos nem compartilhamos seus dados com terceiros.</li>
          </ul>
        </section>
        <section className="card form-acesso">
          <h2>Verificar meus dados</h2>
          <p>Informe o seu e-mail. Enviaremos um link de acesso que vale por 15 minutos.</p>
          {erro === 'link' && <div className="aviso erro" style={{ marginBottom: 14 }}>Esse link expirou ou é inválido. Peça um novo abaixo.</div>}
          <FormAcesso />
        </section>
      </main>
    </>
  );
}

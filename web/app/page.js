import { exigirAdmin } from '@/lib/sessao';
import Topo from './componentes/Topo';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const usuario = await exigirAdmin();

  return (
    <>
      <Topo usuario={usuario} />
      <main className="painel" style={{ maxWidth: 560 }}>
        <section className="card form-acesso">
          <h2>Nova consulta</h2>
          <p>Informe o CPF, e-mail ou ID do cadastro.</p>
          <form action="/painel" method="get">
            <input className="campo" type="text" name="id" required minLength={3} maxLength={120} placeholder="CPF, e-mail ou ID" aria-label="Identificador" autoComplete="off" />
            <button className="btn-primario">Consultar</button>
            <p className="miudo">Use somente para prevenção a fraude e com base legal (LGPD). Cada consulta fica registrada.</p>
          </form>
        </section>
      </main>
    </>
  );
}

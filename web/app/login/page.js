import { redirect } from 'next/navigation';
import { adminDaSessao } from '@/lib/sessao';
import Topo from '../componentes/Topo';
import FormLogin from './FormLogin';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false } };

export default async function Login() {
  if (await adminDaSessao()) redirect('/');
  return (
    <>
      <Topo />
      <main className="painel" style={{ maxWidth: 440 }}>
        <section className="card form-acesso">
          <h2>Acesso restrito</h2>
          <p>Entre com a conta de administrador.</p>
          <FormLogin />
        </section>
      </main>
    </>
  );
}

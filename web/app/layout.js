import { Inter, Sora } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--f-texto' });
const sora = Sora({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--f-titulo' });

const marca = process.env.NEXT_PUBLIC_MARCA || 'Sentinela ID';

export const metadata = {
  title: `${marca} · Verificação de identidade`,
  description: 'Verifique se o seu cadastro tem inconsistências que golpistas podem explorar.',
  robots: { index: false },
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${sora.variable}`}>
      <body>{children}</body>
    </html>
  );
}

const marca = process.env.NEXT_PUBLIC_MARCA || 'Sentinela ID';

export function Escudo({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Z" fill="#fff" fillOpacity=".95" />
      <path d="m8.5 12 2.4 2.4 4.6-4.8" stroke="#1d4ed8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Topo({ email }) {
  return (
    <header className="topo">
      <a className="logo" href={email ? '/painel' : '/'}>
        <span className="logo-escudo"><Escudo /></span>
        {marca}
      </a>
      {email && (
        <div className="topo-dir">
          <span className="selo-verificado">● {email}</span>
          <form action="/sair" method="post">
            <button className="btn-sair" type="submit">Sair</button>
          </form>
        </div>
      )}
    </header>
  );
}

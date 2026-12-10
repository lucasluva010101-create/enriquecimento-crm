// Cards do painel (Server Components: o que está bloqueado nem chega ao navegador).
const checkoutUrl = process.env.NEXT_PUBLIC_CHECKOUT_URL || '/assinar';
const preco = process.env.NEXT_PUBLIC_PRECO || '';

const TITULO = {
  alto: 'Encontramos inconsistências que indicam risco de fraude',
  medio: 'Seus dados têm pontos de atenção',
  baixo: 'Nenhuma inconsistência relevante encontrada',
};
const ROTULO = { alto: '⚠ Alerta · risco alto', medio: '● Atenção · risco médio', baixo: '✓ Seguro · risco baixo' };
const COR = { alto: '#fb7185', medio: '#fbbf24', baixo: '#34d399' };

export function Perfil({ d }) {
  const l = d.lead || {};
  const inicial = (l.nome || '?').trim().charAt(0).toUpperCase();
  const linhas = [
    ['E-mail', l.email],
    ['Telefone', l.telefone],
    ['Cidade', l.cidade ? `${l.cidade}${l.uf ? ' / ' + l.uf : ''}` : null],
    ['Cadastro', l.status],
    ['Empresa', l.empresa],
    ['Cargo', l.cargo],
  ].filter(([, v]) => v);

  return (
    <section className="card perfil">
      <div className="foto-moldura">
        {d.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.foto} alt="Sua foto encontrada no cadastro" referrerPolicy="no-referrer" />
        ) : (
          <div className="foto-vazia">{inicial}</div>
        )}
        <span className="foto-selo" title="Titular verificado">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="m5 12.5 4.5 4.5L19 7.5" stroke="#04150a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </div>
      <h2>{l.nome || 'Titular'}</h2>
      <p className="sub">Titular verificado por e-mail</p>
      <ul className="dados">
        {linhas.map(([k, v]) => (
          <li key={k}><span>{k}</span><span>{String(v)}</span></li>
        ))}
      </ul>
    </section>
  );
}

function Medidor({ valor, cor }) {
  const v = Math.max(0, Math.min(100, valor ?? 0));
  const comprimento = Math.PI * 70; // semicírculo r=70
  return (
    <div className="medidor" aria-label={`Pontuação de risco ${v} de 100`}>
      <svg width="170" height="100" viewBox="0 0 170 100">
        <path d="M15 90a70 70 0 0 1 140 0" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="14" strokeLinecap="round" />
        <path d="M15 90a70 70 0 0 1 140 0" fill="none" stroke={cor} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={`${(v / 100) * comprimento} ${comprimento}`} style={{ filter: `drop-shadow(0 0 8px ${cor})` }} />
      </svg>
      <div className="num">{valor ?? '–'}</div>
      <div className="leg">índice de risco</div>
    </div>
  );
}

export function CardRisco({ risco, assinante }) {
  if (!risco) {
    return (
      <section className="card risco medio">
        <span className="risco-rotulo">● Análise indisponível</span>
        <h2>Não foi possível gerar a análise agora</h2>
        <p className="resumo">Os dados cadastrais foram encontrados, mas a análise de risco não respondeu a tempo. Atualize a página em instantes.</p>
      </section>
    );
  }
  const nivel = risco.nivelRisco in TITULO ? risco.nivelRisco : 'medio';
  const visiveis = assinante ? risco.sinais : risco.sinais.slice(0, 2);
  const ocultos = risco.sinais.length - visiveis.length + (assinante ? 0 : risco.dadosFaltantes.length);

  return (
    <section className={`card risco ${nivel}`} role={nivel === 'alto' ? 'alert' : undefined}>
      <div className="risco-topo">
        <div>
          <span className="risco-rotulo">{ROTULO[nivel]}</span>
          <h2>{TITULO[nivel]}</h2>
          {risco.resumo && <p className="resumo">{risco.resumo}</p>}
        </div>
        <Medidor valor={risco.pontuacao} cor={COR[nivel]} />
      </div>

      <ul className="sinais">
        {visiveis.map((s, i) => (
          <li key={i} className={s.tipo}>
            <span className="ic">{s.tipo === 'positivo' ? '✓' : '!'}</span>
            <span>{s.descricao}</span>
          </li>
        ))}
      </ul>

      {ocultos > 0 && (
        <div className="bloqueado">
          <div className="fantasma" aria-hidden="true">
            {Array.from({ length: Math.min(ocultos, 4) }).map((_, i) => <i key={i} style={{ width: `${88 - i * 13}%` }} />)}
          </div>
          <div className="sobre">🔒 +{ocultos} {ocultos === 1 ? 'item' : 'itens'} no relatório completo</div>
        </div>
      )}

      {assinante && risco.recomendacao && <p className="resumo" style={{ marginTop: 18 }}><b>Recomendação:</b> {risco.recomendacao}</p>}
    </section>
  );
}

export function CardCheckout({ risco }) {
  const alto = risco?.nivelRisco === 'alto';
  return (
    <section className="card cta">
      <div>
        <h3>{alto ? 'Proteja seu nome antes que alguém use essas brechas' : 'Mantenha seu nome protegido'}</h3>
        <p>Veja todos os pontos encontrados, o passo a passo para corrigir cada um e receba alertas quando algo mudar nos seus dados.</p>
        <ul>
          <li>Relatório completo com todas as inconsistências</li>
          <li>Monitoramento contínuo do seu cadastro</li>
          <li>Alerta imediato por e-mail a cada mudança</li>
        </ul>
      </div>
      <div>
        <a className="btn-checkout" href={checkoutUrl}>
          🔓 Liberar Relatório Completo
        </a>
        {preco && <p className="preco">{preco} · cancele quando quiser</p>}
      </div>
    </section>
  );
}

export function CardMapa({ loc, assinante }) {
  if (!loc) {
    return (
      <section className="card mapa">
        <div className="mapa-cab"><h3>Região associada aos seus dados</h3></div>
        <div className="mapa-vazio">Nenhuma localização associada ao seu cadastro.</div>
      </section>
    );
  }
  // Embed sem chave (o centro já vem arredondado do back-end: ~1 km).
  const src = `https://www.google.com/maps?q=${Number(loc.lat)},${Number(loc.lng)}&z=14&output=embed&hl=pt-BR`;
  const pontos = loc.pontosProximos || [];

  return (
    <section className="card mapa">
      <div className="mapa-cab">
        <h3>Região associada aos seus dados</h3>
        <span>Raio aproximado de {loc.precisaoM >= 1000 ? `${(loc.precisaoM / 1000).toFixed(1)} km` : `${loc.precisaoM} m`}</span>
      </div>
      <div className="mapa-quadro">
        <iframe src={src} title="Mapa da região" referrerPolicy="no-referrer"sandbox="allow-scripts allow-same-origin allow-popups" />
        <div className="mapa-raio" aria-hidden="true" />
      </div>
      <div className="mapa-rodape">
        <span>{loc.enderecoGoogle || 'Localização aproximada'}</span>
        <span>
          {pontos.length > 0 && (assinante ? `${pontos.length} pontos de referência próximos` : `🔒 ${pontos.length} pontos de referência no relatório completo`)}
        </span>
      </div>
    </section>
  );
}

export function Carregando() {
  return (
    <>
      <div className="analisando"><span className="radar" /> Cruzando suas informações com as bases de verificação…</div>
      <div className="grade">
        <div className="esqueleto" style={{ height: 520 }} />
        <div className="col">
          <div className="esqueleto" style={{ height: 300 }} />
          <div className="esqueleto" style={{ height: 180 }} />
          <div className="esqueleto" style={{ height: 380 }} />
        </div>
      </div>
    </>
  );
}

export function CardErro({ d }) {
  const semRegistro = d.httpStatus === 404;
  return (
    <section className="card risco baixo" style={{ maxWidth: 720 }}>
      <span className="risco-rotulo">{semRegistro ? '✓ Nada encontrado' : '● Serviço indisponível'}</span>
      <h2>{semRegistro ? 'Não encontramos registros para esse identificador' : 'Não conseguimos concluir a verificação agora'}</h2>
      <p className="resumo">
        {semRegistro
          ? 'Isso é um bom sinal: o identificador não aparece nas bases consultadas.'
          : 'Tente de novo em alguns minutos. Se persistir, fale com o suporte.'}
      </p>
      {!semRegistro && (d.erro || d.fontes?.validacao) && (
        <p className="miudo" style={{ marginTop: 12 }}>
          Detalhe técnico: {d.erro || d.fontes.validacao.erro || d.fontes.validacao.motivo || d.fontes.validacao.status}
          {d.httpStatus ? ` (HTTP ${d.httpStatus})` : ''}
        </p>
      )}
    </section>
  );
}

// Componente visual puro: recebe o JSON da rota /api/validate e desenha o painel.
//   <Dashboard dados={json} assinante={false} />
// Server Component: o que está bloqueado (assinante=false) não é enviado ao navegador.
import { Perfil, CardRisco, CardMapa, CardCheckout, CardErro, CardDocumentos, CardRawData } from '../painel/cards';

const rotuloFonte = { validacao: 'Base cadastral', places: 'Google Maps', claude: 'Análise por IA', openai: 'Análise por IA' };
const rotuloStatus = { ok: 'ok', pulado: 'indisponível', erro: 'falhou', tempo_esgotado: 'demorou', nao_encontrado: 'sem registro' };

export default function Dashboard({ dados, assinante = false }) {
  const d = dados;
  if (!d?.ok) return <CardErro d={d || {}} />;

  return (
    <>
      {d.parcial && (
        <div className="faixa-parcial">Parte da análise demorou mais que o normal e não entrou neste relatório. Atualize a página em alguns instantes.</div>
      )}
      <div className="grade">
        <div className="col">
          {/* 1. Perfil Principal */}
          <Perfil d={d} />
          
          {/* 2. Evidências Documentais (Abaixo do Perfil para impacto imediato) */}
          <CardDocumentos d={d} assinante={assinante} />
          
          {/* 3. Prova Técnica / Terminal (No final da coluna esquerda) */}
          <CardRawData d={d} assinante={assinante} />
        </div>
        <div className="col">
          {/* 4. Análise de Risco e Checkout */}
          <CardRisco risco={d.risco} assinante={assinante} />
          {!assinante && <CardCheckout risco={d.risco} />}
          
          {/* 5. Localização */}
          <CardMapa loc={d.localizacao} assinante={assinante} />
        </div>
      </div>
      <div className="rodape-fontes">
        {Object.entries(d.fontes || {}).map(([k, v]) => (
          <span key={k}>{rotuloFonte[k] || k}: {rotuloStatus[v.status] || v.status}{v.ms ? ` · ${(v.ms / 1000).toFixed(1)}s` : ''}</span>
        ))}
        {d.duracaoMs != null && <span>Gerado em {(d.duracaoMs / 1000).toFixed(1)}s</span>}
      </div>
    </>
  );
}

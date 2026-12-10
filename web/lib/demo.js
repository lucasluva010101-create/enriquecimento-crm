import 'server-only';

// Perfis FICTÍCIOS para validar a interface (/painel?demo=alto|medio|baixo).
// Só funcionam fora de produção. Nenhum dado real, nenhuma chamada externa.
export const demoLigado = () => process.env.NODE_ENV !== 'production' || process.env.DEMO_MODE === '1';

const avatar = (iniciais, cor) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cor}"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><circle cx="100" cy="78" r="38" fill="#fff" fill-opacity=".85"/><path d="M28 196c6-42 36-66 72-66s66 24 72 66z" fill="#fff" fill-opacity=".85"/><text x="100" y="186" font-family="Arial" font-size="22" font-weight="700" text-anchor="middle" fill="${cor}">${iniciais}</text></svg>`,
  ).toString('base64')}`;

const pontos = [
  { nome: 'Agência bancária (exemplo)', categoria: 'Banco', distanciaM: 180 },
  { nome: 'Cartório (exemplo)', categoria: 'Cartório', distanciaM: 420 },
  { nome: 'Shopping (exemplo)', categoria: 'Shopping', distanciaM: 760 },
];

const base = (nome, iniciais, cor, cidade, uf, lat, lng, risco) => ({
  ok: true,
  parcial: false,
  demo: true,
  duracaoMs: 3412,
  foto: avatar(iniciais, cor),
  lead: { nome, email: 'titular@exemplo.test', telefone: '+55 11 90000-0000', cidade, uf, status: 'ativo' },
  localizacao: {
    lat, lng, aproximada: true, precisaoM: 1100, origem: 'demo',
    enderecoGoogle: `${cidade} - ${uf}, Brasil`,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
    pontosProximos: pontos,
  },
  risco,
  fontes: { validacao: { status: 'ok', ms: 1480 }, places: { status: 'ok', ms: 1210 }, openai: { status: 'ok', ms: 1930 } },
});

export const DEMOS = {
  alto: base('Ana Exemplo da Silva', 'AE', '#f43f5e', 'São Paulo', 'SP', -23.56, -46.66, {
    nivelRisco: 'alto', pontuacao: 82, confianca: 'media',
    resumo: 'Seus dados têm divergências importantes: o telefone cadastrado não corresponde à região do endereço e há dois e-mails diferentes associados ao seu nome. Esse tipo de inconsistência é usado em golpes de abertura de conta e troca de chip.',
    sinais: [
      { tipo: 'alerta', descricao: 'Telefone com DDD de outro estado em relação ao endereço cadastrado.' },
      { tipo: 'alerta', descricao: 'Mais de um e-mail associado ao mesmo cadastro.' },
      { tipo: 'alerta', descricao: 'Endereço sem número informado.' },
      { tipo: 'positivo', descricao: 'Cadastro com status ativo.' },
      { tipo: 'alerta', descricao: 'Data de atualização do cadastro superior a 2 anos.' },
    ],
    dadosFaltantes: ['número do endereço', 'telefone fixo'],
    recomendacao: 'Atualize seu telefone e endereço nas instituições onde você tem conta e ative alertas de movimentação.',
  }),
  medio: base('Bruno Teste Pereira', 'BT', '#f59e0b', 'Belo Horizonte', 'MG', -19.92, -43.94, {
    nivelRisco: 'medio', pontuacao: 48, confianca: 'media',
    resumo: 'Seu cadastro está majoritariamente consistente, mas faltam informações de contato que dificultam a confirmação de identidade em caso de tentativa de fraude.',
    sinais: [
      { tipo: 'alerta', descricao: 'Telefone não confirmado no cadastro.' },
      { tipo: 'positivo', descricao: 'E-mail válido e ativo.' },
      { tipo: 'alerta', descricao: 'Endereço incompleto.' },
    ],
    dadosFaltantes: ['telefone confirmado'],
    recomendacao: 'Confirme seu telefone e complete o endereço para reduzir a exposição.',
  }),
  baixo: base('Carla Modelo Souza', 'CM', '#10b981', 'Curitiba', 'PR', -25.43, -49.27, {
    nivelRisco: 'baixo', pontuacao: 12, confianca: 'alta',
    resumo: 'Não encontramos inconsistências relevantes nos seus dados. Seu cadastro está completo e coerente entre as fontes consultadas.',
    sinais: [
      { tipo: 'positivo', descricao: 'Telefone e endereço da mesma região.' },
      { tipo: 'positivo', descricao: 'E-mail válido e ativo.' },
      { tipo: 'positivo', descricao: 'Cadastro com status ativo.' },
    ],
    dadosFaltantes: [],
    recomendacao: 'Mantenha seus dados atualizados e acompanhe seu CPF periodicamente.',
  }),
};

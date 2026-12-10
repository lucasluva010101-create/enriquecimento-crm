// Upstreams falsos: validação (1,5 s) e OpenAI (2 s; "lento" = 30 s).
import http from 'node:http';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
http.createServer(async (req, res) => {
  let body = '';
  for await (const c of req) body += c;
  res.setHeader('content-type', 'application/json');
  if (req.url.startsWith('/validacao/')) {
    const id = decodeURIComponent(req.url.split('/')[2]);
    if (req.headers['x-api-key'] !== 'chave-validacao') { res.statusCode = 401; return res.end('{}'); }
    if (id === 'inexistente') { res.statusCode = 404; return res.end('{}'); }
    await sleep(1500);
    return res.end(JSON.stringify({ data: { nome: id === 'lenta' ? 'Empresa Lenta' : 'Padaria Exemplo LTDA', email: 'contato@exemplo.com.br', telefone: '11999990000',
      foto_url: 'https://picsum.photos/200', endereco: { logradouro: 'Av. Paulista', numero: '1000', cidade: 'São Paulo', uf: 'SP' },
      latitude: -23.563112, longitude: -46.654412, status: 'ativo' } }));
  }
  if (req.url === '/v1/chat/completions') {
    const msgs = JSON.parse(body).messages;
    const lento = msgs[1].content.includes('Lenta');
    await sleep(lento ? 30000 : 2000);
    return res.end(JSON.stringify({ model: 'mock', usage: { total_tokens: 321 }, choices: [{ message: { content: JSON.stringify({
      nivelRisco: 'baixo', pontuacao: 18, resumo: 'Cadastro consistente.', sinais: [{ tipo: 'positivo', descricao: 'e-mail corporativo' }],
      dadosFaltantes: ['CNPJ'], recomendacao: 'Seguir para contato.', confianca: 'media', recebeuFoto: msgs[1].content.includes('picsum') }) } }] }));
  }
  res.statusCode = 404; res.end('{}');
}).listen(4469, () => console.log('mock 4469'));

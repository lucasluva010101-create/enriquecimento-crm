import { config } from '../config.js';

export async function summarizeRisk(lead, { signal }) {
  const apiKey = process.env.CLAUDE_API_KEY;
  const model = process.env.CLAUDE_MODEL || 'claude-haiku-5-5';

  if (!apiKey) throw new Error('CLAUDE_API_KEY não configurada');

  const prompt = `Analise os seguintes dados de exposição de identidade e retorne um JSON estrito:
  Dados: ${JSON.stringify(lead)}
  
  O JSON deve conter:
  - nivelRisco: "baixo", "médio" ou "alto"
  - pontuacao: 0 a 100
  - resumo: frase curta sobre a exposição
  - sinais: array de strings com pontos críticos
  - recomendacao: ação sugerida`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    signal,
    body: JSON.stringify({
      model: model,
      max_tokens: 450,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Erro Claude API: ${response.status} - ${err}`);
  }

  const data = await response.json();
  const text = data.content[0].text;
  
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error('IA retornou formato inválido');
  }
}

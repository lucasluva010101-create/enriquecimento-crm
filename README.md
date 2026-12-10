# Enriquecimento de Leads para CRM

- `api/`: back-end Node/Express (Railway), porta local 4460
- `web/`: dashboard Next.js (Vercel), próxima etapa

## POST /api/validate

```http
POST /api/validate
x-api-key: <API_KEYS>
content-type: application/json

{ "id": "12345678000190" }
```

### Orquestração

```
t=0 ──► API_VALIDACAO ──┬──► Google Places ──┐
                        └──► OpenAI ─────────┴──► JSON único
               ▲ VALIDATE_DEADLINE_MS cancela o que ainda estiver pendente
```

- Tempo total ≈ validação + max(Places, OpenAI). Sem o paralelismo, seria a soma das três.
- Cada API tem um timeout próprio, e a rota inteira tem um **prazo global**. Uma API lenta é cancelada
  (o fetch é abortado) e a resposta sai com `parcial: true`, trazendo o que as outras devolveram.
- O formato é sempre o mesmo: as chaves existem mesmo quando a fonte falhou (ficam `null`), e `fontes` diz o status de cada uma
  (`ok`, `pulado`, `erro`, `tempo_esgotado`, `nao_encontrado`).
- Requisições iguais ao mesmo tempo dividem uma única execução. Resultados completos ficam 24 h em cache.

### Resposta

```jsonc
{
  "ok": true, "parcial": false, "id": "…", "duracaoMs": 3566, "cache": false,
  "foto": "https://…",                       // só https ou data:image
  "lead": { "nome", "email", "telefone", "empresa", "cargo", "cidade", "uf", "status", "enderecoTexto" },
  "localizacao": { "lat", "lng", "aproximada": true, "precisaoM": 1100, "enderecoGoogle", "mapsUrl",
                   "pontosProximos": [{ "nome", "categoria", "distanciaM", "nota", "mapsUrl" }] },
  "risco": { "nivelRisco": "baixo|medio|alto", "pontuacao", "resumo", "sinais": [], "dadosFaltantes": [], "recomendacao", "confianca" },
  "fontes": { "validacao": {…}, "places": {…}, "openai": {…} },
  "dadosValidacao": { … }                    // bruto do fornecedor, sem foto e sem coordenadas
}
```

Códigos HTTP: 200 (validação ok, mesmo parcial), 400 (id inválido), 401 (sem chave), 404 (ID não encontrado), 502 (validação fora do ar).

## Rodar

```powershell
cd api; npm install; copy .env.example .env   # preencha o .env
npm run dev
npm test
```

## Deploy no Railway

- Produção: https://enriquecimento-crm-production.up.railway.app (`/health` é público)
- GitHub privado `lucasluva010101-create/enriquecimento-crm`. Cada push na `main` faz deploy sozinho.
- Railway: projeto `enriquecimento-crm` (e22f32c2-…), serviço 7698c9c2-…, Root Directory `/api`, healthcheck `/health`.
- As variáveis estão em `.env.example`. Sem `API_KEYS` em produção, a API não sobe (fail-closed).

## Front na Vercel

O site inteiro fica atrás de **um único login de administrador** (sem cadastro público). Variáveis na Vercel:

- `ADMIN_USER`: nome do usuário admin.
- `ADMIN_PASSWORD_HASH`: gere com `cd web; npm run hash-senha` (a senha nunca fica no ambiente, só o hash scrypt). Trocar o hash derruba as sessões abertas.
- `SESSION_SECRET`: 32+ caracteres aleatórios.
- `BACKEND_URL` e `BACKEND_API_KEY` (o mesmo valor de `API_KEYS` no Railway).

Cada página checa a sessão no servidor (`exigirAdmin()`); o `proxy.js` só redireciona cedo. Toda consulta gera um log `evt: consulta` com o ID mascarado.

## Segurança e LGPD (já aplicado)

- A chave `x-api-key` fica só no servidor do Next. Ela nunca vai para o navegador, e a comparação é em tempo constante.
- Rate limit por IP, `helmet`, corpo JSON de no máximo 10 kB, CORS fechado por padrão.
- URLs de fornecedor vêm só do ambiente (sem SSRF), e o `{id}` é codificado na URL.
- As coordenadas são arredondadas (≈1,1 km) antes de ir ao Google e ao front. A OpenAI não recebe foto nem coordenadas.
- O prompt da IA proíbe inferir dado sensível (saúde, religião, etnia etc.) e rotina ou paradeiro de pessoas, e ignora instruções que venham escondidas nos dados.
- Os logs mascaram o ID (`123***90`). Erros de fornecedor não repassam o corpo da resposta.
- Foto aceita só `https://` ou `data:image/(png|jpeg|webp)`. No front, renderize com `<img src>`, nunca com `innerHTML`.

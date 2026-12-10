// Exemplo de chamada no front (componente client). Chama a rota do próprio site, nunca o Railway direto.
export async function validarLead(id) {
  const r = await fetch('/api/validate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  const data = await r.json();
  // Campos sempre presentes (null quando a fonte não respondeu):
  //   data.foto              → <img src={data.foto} />  (nunca innerHTML)
  //   data.risco             → { nivelRisco, pontuacao, resumo, sinais[], recomendacao }
  //   data.localizacao       → { lat, lng, enderecoGoogle, mapsUrl, pontosProximos[] }
  //   data.parcial / fontes  → mostrar aviso "alguma fonte demorou" quando parcial === true
  return data;
}

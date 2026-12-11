import { config } from '../config.js';
import { requestJson, ProviderError } from '../lib/http.js';

export async function callValidacao(id, { signal } = {}) {
  const { url, key, authHeader, authScheme, timeoutMs } = config.validacao;
  if (!url) throw new ProviderError('API_VALIDACAO_URL não configurada');
  const headers = key ? { [authHeader]: authScheme ? `${authScheme} ${key}` : key } : {};
  const input = String(id).trim();
  const digits = input.replace(/\D/g, '');
  let targetUrl = url;
  let queryValue = digits || input;
  if (input.includes('@') && url.includes('/consultas/cpf')) {
    targetUrl = url.replace('/consultas/cpf', '/consultas/email').replace('cpf={id}', 'email={id}');
    queryValue = input;
  } else if (digits.length === 14 && url.includes('/consultas/cpf')) {
    targetUrl = url.replace('/consultas/cpf', '/consultas/cnpj').replace('cpf={id}', 'cnpj={id}');
    queryValue = digits;
  }
  const usesGet = targetUrl.includes('{id}');
  const finalUrl = usesGet ? targetUrl.replace('{id}', encodeURIComponent(queryValue)) : targetUrl;
  const raw = await requestJson(finalUrl, {
    method: usesGet ? 'GET' : 'POST',
    headers,
    body: usesGet ? undefined : { id: queryValue },
    timeoutMs,
    signal,
  });
  const d = unwrap(raw);
  return { lead: normalize(d), bruto: sanitizeRaw(d) };
}
function unwrap(raw) {
  let d = raw;
  for (let i = 0; i < 3; i++) {
    if (Array.isArray(d)) d = d[0];
    else if (d && typeof d === 'object' && (d.data || d.result || d.resultado || d.dados)) {
      d = d.data || d.result || d.resultado || d.dados;
    } else break;
  }
  if (!d || typeof d !== 'object') throw new ProviderError('resposta vazia');
  return d;
}
const pick = (o, keys) => {
  for (const k of keys) {
    const v = k.split('.').reduce((acc, p) => (acc == null ? undefined : acc[p]), o);
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return null;
};
const PHOTO_KEYS = ['foto', 'fotoUrl', 'foto_url', 'foto_oficial', 'foto_google', 'photo', 'photoUrl', 'photo_url', 'avatar', 'avatarUrl', 'imagem', 'image', 'picture'];
function safePhoto(v) {
  if (typeof v !== 'string') return null;
  if (/^https:\/\//i.test(v)) return v;
  if (/^data:image\/(png|jpe?g|webp);base64,/i.test(v) && v.length < 2_000_000) return v;
  if (/^[A-Za-z0-9+/=\s]{200,}$/.test(v) && v.length < 2_000_000) return `data:image/jpeg;base64,${v.replace(/\s/g, '')}`;
  return null;
}
function normalize(d) {
  const lat = Number(pick(d, ['lat', 'latitude', 'location.lat', 'localizacao.lat', 'endereco.lat', 'geo.lat', 'coordenadas.lat']));
  const lng = Number(pick(d, ['lng', 'lon', 'longitude', 'location.lng', 'localizacao.lng', 'endereco.lng', 'geo.lng', 'coordenadas.lng']));
  const enderecoObj = pick(d, ['endereco', 'address', 'serasa_completo.enderecos.0', 'delivery_addresses.0']);
  const enderecoTexto = typeof enderecoObj === 'string' ? enderecoObj : enderecoObj && typeof enderecoObj === 'object'
    ? [pick(enderecoObj, ['logradouro', 'rua', 'street']), pick(enderecoObj, ['numero', 'number']), pick(enderecoObj, ['bairro', 'neighborhood']), pick(enderecoObj, ['cidade', 'municipio', 'city']), pick(enderecoObj, ['uf', 'estado', 'state']), pick(enderecoObj, ['cep', 'zip', 'postalCode', 'zip_code'])].filter(Boolean).join(', ')
    : [pick(d, ['logradouro', 'rua']), pick(d, ['numero']), pick(d, ['bairro']), pick(d, ['cidade', 'municipio']), pick(d, ['uf', 'estado'])].filter(Boolean).join(', ');
  return {
    nome: pick(d, ['nome', 'name', 'nome_completo', 'razaoSocial', 'razao_social', 'nomeCompleto', 'full_name']),
    documento: pick(d, ['documento', 'cpf', 'cnpj', 'document']),
    email: pick(d, ['email', 'e-mail', 'mail', 'emails.0.email', 'paycom.email']),
    telefone: pick(d, ['telefone', 'phone', 'celular', 'mobile', 'whatsapp', 'phones.0', 'historico_telefones.0.telefone']),
    empresa: pick(d, ['empresa', 'company', 'organizacao', 'organization', 'empresas.0.razao_social', 'empresas_vinculadas.0.razao_social']),
    cargo: pick(d, ['cargo', 'role', 'title', 'jobTitle', 'occupation_name', 'empresas.0.qualificacao_socio']),
    cidade: pick(d, ['cidade', 'municipio', 'city', 'endereco.cidade', 'address.city', 'serasa_completo.enderecos.0.city', 'delivery_addresses.0.city']),
    uf: pick(d, ['uf', 'estado', 'state', 'endereco.uf', 'address.state', 'serasa_completo.enderecos.0.state', 'delivery_addresses.0.state', 'estado_cpf']),
    status: pick(d, ['status', 'situacao', 'data_quality.federal_status', 'valid', 'valido']),
    foto: safePhoto(pick(d, PHOTO_KEYS)),
    enderecoTexto: enderecoTexto || null,
    coordenadas: Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0) ? { lat, lng } : null,
  };
}
const COORD_KEYS = new Set(['lat', 'lng', 'lon', 'latitude', 'longitude', 'coordenadas', 'coordinates', 'geo', 'location', 'localizacao']);
const DROP = new Set([...PHOTO_KEYS, ...COORD_KEYS]);

function sanitizeRaw(v, depth = 0) {
  if (depth > 6 || v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map((x) => sanitizeRaw(x, depth + 1));
  const out = {};
  for (const [k, val] of Object.entries(v)) {
    if (!DROP.has(k)) out[k] = sanitizeRaw(val, depth + 1);
  }
  return out;
}

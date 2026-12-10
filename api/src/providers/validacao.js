// 1) API_VALIDACAO — dados básicos + foto do lead.
// O formato da resposta varia por fornecedor, então normalizamos procurando nomes de campo comuns
// e devolvemos também o bruto (sem a foto, que já vai em lead.foto).
import { config } from '../config.js';
import { requestJson, ProviderError } from '../lib/http.js';

export async function callValidacao(id, { signal } = {}) {
  const { url, key, authHeader, authScheme, timeoutMs } = config.validacao;
  if (!url) throw new ProviderError('API_VALIDACAO_URL não configurada');

  const headers = key ? { [authHeader]: authScheme ? `${authScheme} ${key}` : key } : {};
  const usesGet = url.includes('{id}');
  const raw = await requestJson(usesGet ? url.replace('{id}', encodeURIComponent(id)) : url, {
    method: usesGet ? 'GET' : 'POST',
    headers,
    body: usesGet ? undefined : { id },
    timeoutMs,
    signal,
  });

  const d = unwrap(raw);
  return { lead: normalize(d), bruto: sanitizeRaw(d) };
}

// Muitos fornecedores embrulham em { data: {...} } ou { result: {...} } ou [ {...} ].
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

const PHOTO_KEYS = ['foto', 'fotoUrl', 'foto_url', 'photo', 'photoUrl', 'photo_url', 'avatar', 'avatarUrl', 'imagem', 'image', 'picture'];

function safePhoto(v) {
  if (typeof v !== 'string') return null;
  if (/^https:\/\//i.test(v)) return v;
  if (/^data:image\/(png|jpe?g|webp);base64,/i.test(v) && v.length < 2_000_000) return v;
  if (/^[A-Za-z0-9+/=\s]{200,}$/.test(v) && v.length < 2_000_000) return `data:image/jpeg;base64,${v.replace(/\s/g, '')}`;
  return null; // http:// e outros esquemas são descartados (mixed content / javascript:)
}

function normalize(d) {
  const lat = Number(pick(d, ['lat', 'latitude', 'location.lat', 'localizacao.lat', 'endereco.lat', 'geo.lat', 'coordenadas.lat']));
  const lng = Number(pick(d, ['lng', 'lon', 'longitude', 'location.lng', 'localizacao.lng', 'endereco.lng', 'geo.lng', 'coordenadas.lng']));
  const enderecoObj = pick(d, ['endereco', 'address']);
  const enderecoTexto =
    typeof enderecoObj === 'string'
      ? enderecoObj
      : enderecoObj && typeof enderecoObj === 'object'
        ? [
            pick(enderecoObj, ['logradouro', 'rua', 'street']),
            pick(enderecoObj, ['numero', 'number']),
            pick(enderecoObj, ['bairro', 'neighborhood']),
            pick(enderecoObj, ['cidade', 'municipio', 'city']),
            pick(enderecoObj, ['uf', 'estado', 'state']),
            pick(enderecoObj, ['cep', 'zip', 'postalCode']),
          ].filter(Boolean).join(', ')
        : [pick(d, ['logradouro', 'rua']), pick(d, ['numero']), pick(d, ['bairro']), pick(d, ['cidade', 'municipio']), pick(d, ['uf', 'estado'])]
            .filter(Boolean).join(', ');

  return {
    nome: pick(d, ['nome', 'name', 'razaoSocial', 'razao_social', 'nomeCompleto', 'full_name']),
    documento: pick(d, ['documento', 'cnpj', 'document']),
    email: pick(d, ['email', 'e-mail', 'mail']),
    telefone: pick(d, ['telefone', 'phone', 'celular', 'mobile', 'whatsapp']),
    empresa: pick(d, ['empresa', 'company', 'organizacao', 'organization']),
    cargo: pick(d, ['cargo', 'role', 'title', 'jobTitle']),
    cidade: pick(d, ['cidade', 'municipio', 'city', 'endereco.cidade', 'address.city']),
    uf: pick(d, ['uf', 'estado', 'state', 'endereco.uf', 'address.state']),
    status: pick(d, ['status', 'situacao', 'valid', 'valido']),
    foto: safePhoto(pick(d, PHOTO_KEYS)),
    enderecoTexto: enderecoTexto || null,
    coordenadas: Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0) ? { lat, lng } : null,
  };
}

// O bruto vai para o front: sem foto (já está em `foto`) e sem coordenadas exatas
// (senão o arredondamento de localizacao não serviria para nada). Remove em qualquer nível.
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

// 2) Google Places API (New) — localização do lead + pontos de interesse próximos.
// Docs: https://developers.google.com/maps/documentation/places/web-service/nearby-search
import { config } from '../config.js';
import { requestJson } from '../lib/http.js';

const BASE = 'https://places.googleapis.com/v1';

const round = (n) => Number(n.toFixed(config.coordDecimals));
const approx = ({ lat, lng }) => ({ lat: round(lat), lng: round(lng) });

const headers = (fieldMask) => ({ 'X-Goog-Api-Key': config.places.key, 'X-Goog-FieldMask': fieldMask });

/**
 * Resolve a localização do lead (coordenadas da validação ou, se não houver, o endereço via Text Search)
 * e busca os pontos próximos. Devolve null se o lead não tiver nenhuma pista de local.
 */
export async function locateAndSearch({ coordenadas, enderecoTexto }, { signal } = {}) {
  let origem = 'validacao';
  let coords = coordenadas;
  let enderecoGoogle = null;

  if (!coords && enderecoTexto) {
    const g = await geocodeAddress(enderecoTexto, signal);
    if (g) {
      coords = g.coords;
      enderecoGoogle = g.endereco;
      origem = 'google_text_search';
    }
  }
  if (!coords) return null;

  const centro = approx(coords);
  const pontosProximos = await nearbyPlaces(centro, signal);
  return {
    ...centro,
    aproximada: true,
    precisaoM: config.coordDecimals === 3 ? 110 : 1100,
    origem,
    enderecoGoogle,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${centro.lat},${centro.lng}`,
    pontosProximos,
  };
}

async function geocodeAddress(texto, signal) {
  const r = await requestJson(`${BASE}/places:searchText`, {
    method: 'POST',
    headers: headers('places.location,places.formattedAddress'),
    body: { textQuery: texto, languageCode: 'pt-BR', regionCode: 'BR', pageSize: 1 },
    timeoutMs: config.places.timeoutMs,
    signal,
  });
  const p = r.places?.[0];
  if (!p?.location) return null;
  return { coords: { lat: p.location.latitude, lng: p.location.longitude }, endereco: p.formattedAddress || null };
}

async function nearbyPlaces(center, signal) {
  const { radiusM, maxResults, includedTypes, timeoutMs } = config.places;
  const body = {
    maxResultCount: maxResults,
    rankPreference: 'DISTANCE',
    languageCode: 'pt-BR',
    regionCode: 'BR',
    locationRestriction: { circle: { center: { latitude: center.lat, longitude: center.lng }, radius: radiusM } },
  };
  if (includedTypes.length) body.includedTypes = includedTypes;

  const r = await requestJson(`${BASE}/places:searchNearby`, {
    method: 'POST',
    headers: headers(
      'places.displayName,places.formattedAddress,places.primaryType,places.primaryTypeDisplayName,places.rating,places.userRatingCount,places.location,places.googleMapsUri,places.businessStatus',
    ),
    body,
    timeoutMs,
    signal,
  });

  return (r.places || []).map((p) => ({
    nome: p.displayName?.text || null,
    categoria: p.primaryTypeDisplayName?.text || p.primaryType || null,
    endereco: p.formattedAddress || null,
    nota: p.rating ?? null,
    avaliacoes: p.userRatingCount ?? null,
    distanciaM: p.location ? Math.round(haversine(center, { lat: p.location.latitude, lng: p.location.longitude })) : null,
    aberto: p.businessStatus ? p.businessStatus === 'OPERATIONAL' : null,
    mapsUrl: p.googleMapsUri || null,
  }));
}

function haversine(a, b) {
  const R = 6371000;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

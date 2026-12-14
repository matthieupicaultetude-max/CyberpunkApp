// Règles pures de la synchronisation (testées sans Firebase ni navigateur).

// Clés du navigateur qui restent propres à chaque appareil.
const LOCAL_ONLY = new Set(['fia-session', 'fia-campaign', 'fia-client-id']);
const LOCAL_ONLY_PREFIXES = ['fia-glossary-received-'];

/** Indique si une clé localStorage doit être partagée avec la campagne. */
export function isSyncedKey(key) {
  if (typeof key !== 'string' || !key.startsWith('fia-')) return false;
  if (LOCAL_ONLY.has(key)) return false;
  if (LOCAL_ONLY_PREFIXES.some(prefix => key.startsWith(prefix))) return false;
  // Les identifiants de document Firestore ne peuvent pas contenir « / ».
  return !key.includes('/') && key.length <= 200;
}

/** Normalise le code saisi : majuscules, lettres, chiffres et tirets, 4 à 24 caractères. */
export function normalizeCampaignCode(input) {
  const code = String(input ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9-]/g, '');
  return code.length >= 4 && code.length <= 24 ? code : null;
}

// Un document Firestore est limité à 1 Mio. Un caractère peut peser jusqu'à 3 octets en UTF-8 :
// 300 000 caractères restent sous la limite quel que soit le texte (portraits base64 compris).
export const CHUNK_SIZE = 300_000;

/** Découpe une valeur en morceaux stockables dans des documents séparés. */
export function splitValue(value, size = CHUNK_SIZE) {
  const text = String(value);
  if (text.length === 0) return [''];
  const parts = [];
  for (let i = 0; i < text.length; i += size) parts.push(text.slice(i, i + size));
  return parts;
}

/** Reconstitue une valeur ; renvoie null s'il manque un morceau. */
export function joinValue(parts, expected) {
  if (!Array.isArray(parts) || parts.length !== expected) return null;
  if (parts.some(part => typeof part !== 'string')) return null;
  return parts.join('');
}

/** Identifiant du document qui porte le morceau `index` d'une révision. */
export function chunkId(key, rev, index) {
  return `${key}~${rev}~${index}`;
}

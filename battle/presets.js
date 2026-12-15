// Cartes préparées à l'avance par le MJ (presets) : image, grille, jetons et décors.
// L'index (nom, date, résumé) est sous fia-table-presets-v1 ; chaque carte sous fia-table-preset-<id>,
// pour que la liste reste légère et que les images se synchronisent une par une.
import { normalizeMap } from './model.js';

export const PRESETS_KEY = 'fia-table-presets-v1';
export const presetKey = id => `fia-table-preset-${id}`;
export const MAX_PRESETS = 30;

const cleanId = v => String(v ?? '').replace(/[^a-z0-9]/gi, '').slice(0, 16);

/** Index des presets, du plus récent au plus ancien. */
export function normalizePresetIndex(input) {
  const seen = new Set();
  return (Array.isArray(input) ? input : [])
    .map(p => ({
      id: cleanId(p?.id),
      name: String(p?.name ?? '').trim().slice(0, 40) || 'Carte',
      at: Number.isFinite(Number(p?.at)) ? Number(p.at) : 0,
      tokens: Math.max(0, Math.trunc(Number(p?.tokens)) || 0),
      cover: Math.max(0, Math.trunc(Number(p?.cover)) || 0),
      image: !!p?.image,
    }))
    .filter(p => p.id && !seen.has(p.id) && seen.add(p.id))
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_PRESETS);
}

/** Fige la carte actuelle en preset ; un nom déjà pris remplace l'ancien preset du même nom. */
export function makePreset(index, map, name, now = Date.now()) {
  const list = normalizePresetIndex(index);
  const clean = String(name ?? '').trim().slice(0, 40) || `Carte ${list.length + 1}`;
  const same = list.find(p => p.name.toLowerCase() === clean.toLowerCase());
  const id = same?.id || now.toString(36);
  const data = normalizeMap(map);
  const entry = { id, name: clean, at: now, tokens: data.tokens.length, cover: data.cover.length, image: !!data.image };
  return { id, data, replaced: !!same, index: normalizePresetIndex([entry, ...list.filter(p => p.id !== id)]) };
}

/** Carte à poser sur la table à partir d'un preset. */
export function presetToMap(data) {
  return normalizeMap(data);
}

export function removePreset(index, id) {
  return normalizePresetIndex(index).filter(p => p.id !== id);
}

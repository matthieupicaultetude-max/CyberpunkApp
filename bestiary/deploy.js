// Pose des PNJ du bestiaire sur la battlemap (clé synchronisée fia-table-map-v1).
import { normalizeProfile, presetById } from '../battle/combat.js';
import { MAP_KEY, PLAYERS, TOKEN_COLORS, freeCellNear, grid, normalizeMap, normalizePos, posKey } from '../battle/model.js';

export const MAX_TOKENS = 60;

const read = key => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};

/** Ajoute les jetons à la carte donnée (pur) : cases libres autour de `center`, 60 jetons au maximum. */
export function addToMap(map, positions, roster, { hidden = false, center = null, idSeed = Date.now() } = {}) {
  const g = grid(map);
  const start = center || { col: Math.floor(g.cols / 2), row: Math.floor(g.rows / 2) };
  const room = Math.max(0, MAX_TOKENS - map.tokens.length);
  const added = [];
  roster.slice(0, room).forEach((r, i) => {
    const preset = presetById(r.id);
    const cell = freeCellNear(map, positions, start);
    const token = {
      id: `n${(idSeed + i).toString(36)}`.slice(0, 20),
      kind: 'npc',
      label: String(r.label || preset.name).slice(0, 24),
      color: preset.tier === 'Civil' ? TOKEN_COLORS[1] : TOKEN_COLORS[0],
      ...cell,
      hidden,
      profile: normalizeProfile({ preset: preset.id }),
    };
    map.tokens.push(token);
    added.push(token);
  });
  return { map, added, skipped: roster.length - added.length };
}

/** Version branchée sur le stockage local (la synchro pousse ensuite la carte aux autres appareils). */
export function deployNPCs(roster, options = {}) {
  const map = normalizeMap(read(MAP_KEY));
  const positions = Object.fromEntries(PLAYERS.map(p => [p, normalizePos(read(posKey(p)), map)]));
  const res = addToMap(map, positions, roster, options);
  localStorage.setItem(MAP_KEY, JSON.stringify(res.map));
  return res;
}

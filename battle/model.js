// Modèle pur de la battlemap : quadrillage, jetons, distances (règles RED : 1 case = 2 m, diagonale = 1 case).
// La carte et les jetons du MJ sont sous fia-table-map-v1 ; chaque joueur écrit sa position sous
// fia-table-pos-<joueur> : deux appareils qui bougent en même temps ne s'écrasent pas.
import { normalizeProfile } from './combat.js';
import { normalizeCover } from './cover.js';

export const MAP_KEY = 'fia-table-map-v1';
export const posKey = player => `fia-table-pos-${player}`;
export const PLAYERS = ['j1', 'j2'];
export const PLAYER_COLORS = { j1: '#c8ff3d', j2: '#3dd6ff' };
export const TOKEN_COLORS = ['#ff4d6d', '#ffd23d', '#b46bff', '#ff9f3d', '#f2f2ee'];
export const METERS_PER_CELL = 2;

const int = (v, min, max, d) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

export function emptyMap() {
  return { image: '', w: 1600, h: 1000, cols: 24, offX: 0, offY: 0, tokens: [], cover: [] };
}

export function normalizeMap(input) {
  const base = emptyMap();
  if (!input || typeof input !== 'object') return base;
  const image = typeof input.image === 'string' && /^(data:image\/(jpeg|png|webp);base64,|https:\/\/)/.test(input.image) ? input.image : '';
  const w = int(input.w, 100, 8000, base.w);
  const h = int(input.h, 100, 8000, base.h);
  const map = { image, w, h, cols: int(input.cols, 4, 80, base.cols), offX: 0, offY: 0, tokens: [] };
  const cell = cellSize(map);
  map.offX = int(input.offX, 0, Math.floor(cell), 0);
  map.offY = int(input.offY, 0, Math.floor(cell), 0);
  const g = grid(map);
  map.tokens = (Array.isArray(input.tokens) ? input.tokens : []).slice(0, 60).map((t, i) => ({
    id: String(t?.id || `t${i}`).slice(0, 20),
    label: String(t?.label ?? '').slice(0, 24),
    color: TOKEN_COLORS.includes(t?.color) ? t.color : TOKEN_COLORS[0],
    col: int(t?.col, 0, g.cols - 1, 0),
    row: int(t?.row, 0, g.rows - 1, 0),
    hidden: !!t?.hidden,
    kind: t?.kind === 'marker' ? 'marker' : 'npc',
    ...(t?.kind === 'marker' ? {} : { profile: normalizeProfile(t?.profile) }),
    ...(/^data:image\/(jpeg|png|webp);base64,/.test(t?.portrait || '') && t.portrait.length < 150000 ? { portrait: t.portrait } : {}),
  }));
  map.cover = normalizeCover(input.cover, g);
  return map;
}

/** Taille d'une case en pixels de l'image. */
export const cellSize = map => map.w / map.cols;

/** Nombre de colonnes et de lignes entières visibles avec le décalage. */
export function grid(map) {
  const cell = cellSize(map);
  return { cell, cols: Math.max(1, Math.floor((map.w - map.offX) / cell)), rows: Math.max(1, Math.floor((map.h - map.offY) / cell)) };
}

/** Case qui contient le point (x, y) de l'image, bornée à la grille. */
export function cellAt(map, x, y) {
  const g = grid(map);
  return {
    col: Math.min(g.cols - 1, Math.max(0, Math.floor((x - map.offX) / g.cell))),
    row: Math.min(g.rows - 1, Math.max(0, Math.floor((y - map.offY) / g.cell))),
  };
}

/** Centre d'une case en pixels de l'image. */
export function cellCenter(map, { col, row }) {
  const cell = cellSize(map);
  return { x: map.offX + (col + 0.5) * cell, y: map.offY + (row + 0.5) * cell };
}

/** Distance en cases (diagonale = 1 case, comme dans le livre) et en mètres. */
export function distance(a, b) {
  const cells = Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
  return { cells, meters: cells * METERS_PER_CELL };
}

export const distanceLabel = (a, b) => {
  const d = distance(a, b);
  return `${d.cells} case${d.cells > 1 ? 's' : ''} · ${d.meters} m`;
};

export function normalizePos(input, map) {
  if (!input || typeof input !== 'object' || !Number.isFinite(Number(input.col))) return null;
  const g = grid(map);
  return { col: int(input.col, 0, g.cols - 1, 0), row: int(input.row, 0, g.rows - 1, 0) };
}

/** Une case est-elle libre ? (pour éviter d'empiler deux jetons) */
export function occupied(map, positions, cell, ignoreId = '') {
  const all = [
    ...map.tokens.map(t => ({ id: t.id, col: t.col, row: t.row })),
    ...Object.entries(positions).filter(([, p]) => p).map(([id, p]) => ({ id, ...p })),
  ];
  // Un décor intact (couverture) bloque aussi la case.
  return all.some(t => t.id !== ignoreId && t.col === cell.col && t.row === cell.row) || (map.cover || []).some(c => c.hp > 0 && c.col === cell.col && c.row === cell.row);
}

/** Première case libre en spirale autour d'une case. */
export function freeCellNear(map, positions, cell) {
  const g = grid(map);
  for (let r = 0; r < Math.max(g.cols, g.rows); r++) {
    for (let dr = -r; dr <= r; dr++) {
      for (let dc = -r; dc <= r; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== r) continue;
        const c = { col: cell.col + dc, row: cell.row + dr };
        if (c.col < 0 || c.row < 0 || c.col >= g.cols || c.row >= g.rows) continue;
        if (!occupied(map, positions, c)) return c;
      }
    }
  }
  return cell;
}

/** Initiales d'un nom pour le jeton. */
export const initials = name => (String(name || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase();

/** Jetons visibles par un profil : le MJ voit les jetons cachés, pas les joueurs. */
export const visibleTokens = (map, profile) => (profile === 'mj' ? map.tokens : map.tokens.filter(t => !t.hidden));

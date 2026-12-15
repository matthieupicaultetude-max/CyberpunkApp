// Mode combat : tour par tour selon le livre de base (p. 168-169).
// Un tour = 1 action de mouvement (MOVE cases) + 1 action. Courir = utiliser l'action pour un second mouvement.
// Retenir une action (« tenir une ligne ») : l'action est gardée et se déclenche sur un événement choisi,
// ici un ennemi qui entre dans la ligne de mire. « À couvert » : le personnage se déclare abrité.
import { attackPreview, nextTurn, normalizeInit, rollInitiative } from './combat.js';
import { blockingCover, lineCells } from './cover.js';
import { distance } from './model.js';

const int = (v, min, max, d) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

const STANCES = ['cover', 'hold'];

/** État complet du combat (ordre du tour + tour en cours + postures), stocké sous une seule clé. */
export function normalizeCombat(input) {
  const base = normalizeInit(input);
  const ids = new Set(base.order.map(e => e.id));
  const t = input?.turn;
  const turn = t && typeof t.id === 'string' ? { id: t.id.slice(0, 20), moveLeft: int(t.moveLeft, 0, 99, 0), action: int(t.action, 0, 1, 1), ran: !!t.ran } : null;
  const stances = {};
  for (const [id, s] of Object.entries(input?.stances || {})) {
    if (!ids.has(id) || !STANCES.includes(s?.kind)) continue;
    stances[id] = s.kind === 'hold' ? { kind: 'hold', weapon: int(s.weapon, 0, 20, 0) } : { kind: 'cover' };
  }
  const flags = src => Object.fromEntries(Object.keys(src || {}).filter(id => ids.has(id)).map(id => [id, true]));
  const smoke = (Array.isArray(input?.smoke) ? input.smoke : []).slice(0, 20).map(z => ({ col: int(z?.col, -5, 200, 0), row: int(z?.row, -5, 200, 0), until: int(z?.until, 1, 999, 1) }));
  return { ...base, active: !!input?.active && base.order.length > 0, turn, stances, boosted: flags(input?.boosted), burning: flags(input?.burning), smoke };
}

export const currentId = state => state.order[state.current]?.id || '';

/** Début du tour d'un personnage : mouvement plein, une action, sa posture précédente prend fin. */
export function startTurn(state, fighters) {
  const id = currentId(state);
  const f = fighters[id];
  const stances = { ...state.stances };
  delete stances[id];
  return { ...state, stances, turn: id ? { id, moveLeft: f?.move || 0, action: 1, ran: false } : null };
}

/** Lance le combat : initiative REF + 1d10 pour tous les personnages, premier tour. */
export function startCombat(fighterList, random = Math.random) {
  const fighters = Object.fromEntries(fighterList.map(f => [f.id, f]));
  // Kerenzikov : +2 à l'initiative (bonus déjà compté dans initBonus).
  const order = rollInitiative(fighterList.map(f => ({ id: f.id, ref: f.ref + (f.initBonus || 0) })), random);
  return startTurn(normalizeCombat({ active: true, round: 1, current: 0, order, stances: {} }), fighters);
}

/** Fin du tour avec une posture (« cover », « hold » + arme, ou rien), puis personnage suivant encore debout. */
export function endTurn(state, fighters, stance = null) {
  const id = currentId(state);
  const stances = { ...state.stances };
  if (stance?.kind === 'cover') stances[id] = { kind: 'cover' };
  if (stance?.kind === 'hold' && state.turn?.action) stances[id] = { kind: 'hold', weapon: stance.weapon || 0 };
  let next = nextTurn({ ...state, stances });
  for (let i = 0; i < next.order.length; i++) {
    const f = fighters[currentId(next)];
    if (f && f.hp > 0) break;
    next = nextTurn(next);
  }
  // La fumée dure une minute (20 rounds de 3 s).
  next = { ...next, smoke: (next.smoke || []).filter(z => z.until >= next.round) };
  return startTurn(next, fighters);
}

/** Sandevistan (action) : +3 à l'initiative pour le reste du combat ; l'ordre est retrié. */
export function boost(state, id) {
  if (state.boosted?.[id]) return state;
  const cur = currentId(state);
  const order = state.order.map(e => (e.id === id ? { ...e, init: e.init + 3 } : e)).sort((a, b) => b.init - a.init || b.ref - a.ref);
  return { ...state, order, current: Math.max(0, order.findIndex(e => e.id === cur)), boosted: { ...state.boosted, [id]: true } };
}

/** Feu (munitions incendiaires) : allumé par un tir, éteint avec une action. */
export const ignite = (state, id) => ({ ...state, burning: { ...state.burning, [id]: true } });
export function extinguish(state, id) {
  const burning = { ...state.burning };
  delete burning[id];
  return { ...state, burning };
}

export const addSmoke = (state, center) => ({ ...state, smoke: [...(state.smoke || []), { col: center.col, row: center.row, until: state.round + 20 }].slice(-20) });
export const inSmoke = (state, cell) => (state.smoke || []).some(z => Math.max(Math.abs(z.col - cell.col), Math.abs(z.row - cell.row)) <= 2);

export function spendMove(state, cells) {
  if (!state.turn || cells > state.turn.moveLeft) return { ok: false, state };
  return { ok: true, state: { ...state, turn: { ...state.turn, moveLeft: state.turn.moveLeft - cells } } };
}

/** Courir : l'action devient un second mouvement de MOVE cases. */
export function run(state, move) {
  if (!state.turn?.action) return state;
  return { ...state, turn: { ...state.turn, action: 0, ran: true, moveLeft: state.turn.moveLeft + move } };
}

export function spendAction(state) {
  if (!state.turn?.action) return { ok: false, state };
  return { ok: true, state: { ...state, turn: { ...state.turn, action: 0 } } };
}

export const team = token => (token.player ? 'pc' : 'npc');

/**
 * Lignes tenues traversées par un déplacement : pour chaque ennemi qui tient une ligne, première case du trajet
 * qu'il voit (pas de décor intact entre eux) et qu'il peut toucher avec l'arme choisie.
 */
export function holdTriggers(state, tokens, mover, to, cover) {
  const path = [...lineCells(mover, to), { col: to.col, row: to.row }];
  const out = [];
  for (const h of tokens) {
    const s = state.stances[h.id];
    if (s?.kind !== 'hold' || h.id === mover.id || !h.fighter || h.fighter.hp <= 0 || team(h) === team(mover)) continue;
    if (!h.fighter.weapons[s.weapon]) continue;
    for (const cell of path) {
      const cells = distance(h, cell).cells;
      const p = attackPreview(h.fighter, s.weapon, mover.fighter, cells, 'single');
      if (!p.ok) continue;
      if (!p.opposed && blockingCover(cover, h, cell)) continue;
      out.push({ holder: h.id, weapon: s.weapon, cell, cells });
      break;
    }
  }
  return out;
}

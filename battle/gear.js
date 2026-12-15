// Grenades, explosifs et cyberware de combat (livre de base : p. 173-174 explosifs, p. 177 lancer,
// p. 344-346 munitions spéciales, p. 111-116 cyberware, p. 170 tirs visés).
import { blockingCover } from './cover.js';

const die = (sides, random) => 1 + Math.floor(random() * sides);
function d10(random) {
  const first = die(10, random);
  const extra = first === 10 ? die(10, random) : first === 1 ? -die(10, random) : 0;
  return { first, extra, total: first + extra };
}
const dice = (formula, random) => {
  const m = /^(\d+)d(\d+)$/.exec(formula || '');
  if (!m) return { rolls: [], total: 0 };
  const rolls = Array.from({ length: Number(m[1]) }, () => die(Number(m[2]), random));
  return { rolls, total: rolls.reduce((a, b) => a + b, 0) };
};

/** Types de grenade (munitions disponibles en grenade dans le livre). */
export const GRENADES = [
  { id: 'explosive', name: 'Explosive', damage: '6d6', note: '6d6 à toute la zone' },
  { id: 'armorpiercing', name: 'Perforante', damage: '6d6', ablate: 2, note: '6d6, use l’armure de 2' },
  { id: 'incendiary', name: 'Incendiaire', damage: '6d6', burn: true, note: '6d6 ; si les dégâts passent l’armure, la cible prend feu (2 PV à chaque fin de tour)' },
  { id: 'flashbang', name: 'Flashbang', check: 'resist', dv: 15, effect: 'Œil et oreille endommagés pendant 1 minute' },
  { id: 'teargas', name: 'Lacrymogène', check: 'resist', dv: 13, effect: 'Œil endommagé pendant 1 minute (yeux de chair)' },
  { id: 'poison', name: 'Poison', check: 'resist', dv: 13, hpDamage: '2d6', effect: '2d6 PV directs (sans armure)' },
  { id: 'biotoxin', name: 'Biotoxine', check: 'resist', dv: 15, hpDamage: '3d6', effect: '3d6 PV directs (sans armure)' },
  { id: 'sleep', name: 'Somnifère', check: 'resist', dv: 13, effect: 'À terre et inconscient 1 minute (ou jusqu’à être blessé ou secoué)' },
  { id: 'emp', name: 'IEM', check: 'cybertech', dv: 15, effect: '2 cyberwares ou appareils hors service 1 minute (au choix du MJ)' },
  { id: 'smoke', name: 'Fumigène', smoke: true, effect: 'Zone de 10 × 10 m enfumée 1 minute : −4 pour agir dedans ou à travers' },
];
export const grenadeById = id => GRENADES.find(g => g.id === id) || GRENADES[0];

/** Zone d'explosion : 10 m × 10 m = 5 × 5 cases centrées sur la case visée. */
export const inBlast = (center, cell) => Math.max(Math.abs(center.col - cell.col), Math.abs(center.row - cell.row)) <= 2;
export function blastCells(center) {
  const out = [];
  for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) out.push({ col: center.col + dc, row: center.row + dr });
  return out;
}

/** Raté : le MJ choisit où l'explosif tombe dans le carré de 10 m autour de la cible (ici tiré au hasard). */
export function scatter(center, random = Math.random) {
  return { col: center.col + die(5, random) - 3, row: center.row + die(5, random) - 3 };
}

/**
 * Résout une explosion. `targets` : [{ id, col, row, fighter }] (fighter : ref, evasion, spBody, resist, cybertech).
 * Esquive : REF 8+ peut sortir de la zone en battant le jet d'attaque (évasion + d10).
 * Couverture : la cible derrière un décor n'est touchée que si les dégâts détruisent ce décor.
 */
export function resolveBlast({ total, center, targets, cover = [], grenade, damage: damageFormula, random = Math.random }) {
  const g = grenade || GRENADES[0];
  const formula = damageFormula || g.damage;
  const roll = formula ? dice(formula, random) : { rolls: [], total: 0 };
  const critical = /d6$/.test(formula || '') && roll.rolls.filter(r => r === 6).length >= 2;
  const damage = roll.total;
  const coverHits = formula
    ? cover.filter(c => c.hp > 0 && inBlast(center, c)).map(c => ({ id: c.id, before: c.hp, after: Math.max(0, c.hp - damage) }))
    : [];
  const destroyed = new Set(coverHits.filter(h => h.after === 0).map(h => h.id));
  const results = [];
  for (const t of targets) {
    if (!inBlast(center, t) || !t.fighter || t.fighter.hp <= 0) continue;
    const r = { id: t.id };
    if (t.fighter.ref >= 8) {
      const dodge = d10(random);
      r.dodge = t.fighter.evasion + dodge.total;
      if (r.dodge > total) {
        r.dodged = true;
        results.push(r);
        continue;
      }
    }
    if (formula) {
      const block = blockingCover(cover, center, t);
      if (block && !destroyed.has(block.id)) {
        r.covered = block.id;
        results.push(r);
        continue;
      }
      r.sp = t.fighter.spBody;
      r.through = Math.max(0, damage - r.sp);
      r.hpLoss = r.through + (critical && r.through > 0 ? 5 : 0);
      r.ablate = r.through > 0 ? g.ablate || 1 : 0;
      if (g.burn && r.through > 0) r.burning = true;
    }
    if (g.check) {
      const c = d10(random);
      const base = t.fighter[g.check] ?? 0;
      r.check = { base, roll: c.total, total: base + c.total, dv: g.dv };
      r.failed = r.check.total <= g.dv;
      if (r.failed) {
        r.effect = g.effect;
        if (g.hpDamage) {
          const hd = dice(g.hpDamage, random);
          r.hpLoss = (r.hpLoss || 0) + hd.total;
          r.direct = hd.total;
        }
      }
    }
    results.push(r);
  }
  return { damage, rolls: roll.rolls, critical, results, coverHits, smoke: !!g.smoke };
}

/* ---------- Cyberware ---------- */

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// Armes de cyberbras (catégorie de mêlée du livre : légère 1d6, moyenne 2d6, lourde 3d6, très lourde 4d6).
const CYBER_WEAPONS = [
  { match: /wolvers/, name: 'Wolvers', kind: 'melee', damage: '3d6' },
  { match: /rippers/, name: 'Rippers', kind: 'melee', damage: '2d6' },
  { match: /big ?knucks/, name: 'Big Knucks', kind: 'melee', damage: '2d6' },
  { match: /scratchers/, name: 'Scratchers', kind: 'melee', damage: '1d6' },
  { match: /slice/, name: 'Slice ’n Dice', kind: 'melee', damage: '2d6' },
  { match: /cybersnake/, name: 'Cybersnake', kind: 'melee', damage: '4d6' },
  { match: /(popup|retractable).*(grenade)|(grenade).*(popup|retractable)/, name: 'Lance-grenades rétractable', kind: 'grenade', damage: '6d6' },
];

/** Effets de combat du cyberware listé sur une fiche (noms français ou anglais). */
export function cyberEffects(list = []) {
  const names = list.map(c => norm(c?.name ?? c));
  const has = re => names.some(n => re.test(n));
  const fx = { initBonus: 0, sandevistan: false, sp: 0, scope: false, painEditor: false, weapons: [], tags: [] };
  if (has(/kerenzikov/)) {
    fx.initBonus = 2;
    fx.tags.push('Kerenzikov +2 initiative');
  } else if (has(/sandevistan/)) {
    fx.sandevistan = true;
    fx.tags.push('Sandevistan');
  }
  if (has(/(armure|armor).*(sous-cutanee|subdermal)|(sous-cutanee|subdermal).*(armure|armor)/)) fx.sp = 11;
  else if (has(/skin ?weave/)) fx.sp = 7;
  if (fx.sp) fx.tags.push(`Armure implantée PA ${fx.sp}`);
  if (has(/lunette de visee|targeting scope/)) {
    fx.scope = true;
    fx.tags.push('Lunette +1 tir visé');
  }
  if (has(/editeur de douleur|pain editor/)) {
    fx.painEditor = true;
    fx.tags.push('Éditeur de douleur');
  }
  for (const w of CYBER_WEAPONS) if (has(w.match)) fx.weapons.push({ name: w.name, kind: w.kind, damage: w.damage, cyber: true });
  return fx;
}

/* ---------- Tirs visés (p. 170) ---------- */
export const AIMS = [
  { id: 'head', label: 'Tête', note: 'dégâts qui passent l’armure de tête × 2' },
  { id: 'hand', label: 'Objet tenu', note: 'si des dégâts passent, la cible lâche un objet' },
  { id: 'leg', label: 'Jambe', note: 'si des dégâts passent, jambe cassée' },
];
export const aimById = id => AIMS.find(a => a.id === id) || null;

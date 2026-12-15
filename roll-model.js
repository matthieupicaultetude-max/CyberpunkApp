// Assistant de jet : construit un jet pré-rempli à partir de la fiche RED et le résout.
// Module pur (testé sans navigateur).
import { SKILLS, STATS, woundState } from './red-rules.js';
import { autofireTable, rangeBands, rangeTable } from './rules-data.js';

// Types d'arme : compétence utilisée, ligne du tableau de portée, tir automatique possible.
export const WEAPON_KINDS = [
  { id: 'handgun', label: 'Pistolet', skill: 'handgun', range: 0, ranged: true },
  { id: 'smg', label: 'Pistolet-mitrailleur (SMG)', skill: 'handgun', range: 1, ranged: true, autofire: { row: 0, cap: 3 } },
  { id: 'shotgun', label: 'Fusil à pompe', skill: 'shoulderarms', range: 2, ranged: true },
  { id: 'assault', label: 'Fusil d’assaut', skill: 'shoulderarms', range: 3, ranged: true, autofire: { row: 1, cap: 4 } },
  { id: 'sniper', label: 'Fusil de précision', skill: 'shoulderarms', range: 4, ranged: true },
  { id: 'bow', label: 'Arc / arbalète', skill: 'archery', range: 5, ranged: true },
  { id: 'thrown', label: 'Grenade (lancer)', skill: 'athletics', stat: 'DEX', range: 6, ranged: true },
  { id: 'grenade', label: 'Lance-grenades', skill: 'heavyweapons', range: 6, ranged: true },
  { id: 'rocket', label: 'Lance-roquettes', skill: 'heavyweapons', range: 7, ranged: true },
  { id: 'melee', label: 'Arme de mêlée', skill: 'melee', ranged: false },
  { id: 'brawl', label: 'Mains nues (bagarre)', skill: 'brawling', ranged: false },
  { id: 'martial', label: 'Arts martiaux', skill: 'martialarts', ranged: false },
];
export const weaponKind = id => WEAPON_KINDS.find(k => k.id === id) || null;

export const DIFFICULTIES = [
  [9, 'Simple'],
  [13, 'Courant'],
  [15, 'Difficile'],
  [17, 'Professionnel'],
  [21, 'Héroïque'],
  [24, 'Incroyable'],
  [29, 'Légendaire'],
];

const skillById = id => SKILLS.find(s => s[0] === id);
const statLabel = id => STATS.find(s => s[0] === id)?.[1] || id;

/** Dégâts à mains nues selon le CORPS. */
export function brawlDamage(body) {
  return body <= 4 ? '1d6' : body <= 6 ? '2d6' : body <= 10 ? '3d6' : '4d6';
}

function skillPart(sheet, id) {
  const skill = skillById(id);
  return [
    { label: statLabel(skill[2]), value: sheet.stats[skill[2]] || 0 },
    { label: skill[1], value: sheet.skills[id] || 0 },
  ];
}

/**
 * Construit le jet.
 * action : { type: 'skill'|'stat'|'initiative'|'evade'|'attack'|'stabilize'|'facedown'|'role'|'deathsave', id?, weapon?, mode? }
 * options : { aimed, situational (nombre de −2), complementary, extraTime, luck }
 */
export function buildCheck(sheet, action, options = {}) {
  let label = '';
  let parts = [];
  let weapon = null;
  let kind = null;

  switch (action.type) {
    case 'skill': {
      const skill = skillById(action.id);
      label = skill[1];
      parts = skillPart(sheet, action.id);
      break;
    }
    case 'stat':
      label = statLabel(action.id);
      parts = [{ label: statLabel(action.id), value: sheet.stats[action.id] || 0 }];
      break;
    case 'initiative':
      label = 'Initiative';
      parts = [{ label: 'Réflexes', value: sheet.stats.REF || 0 }];
      break;
    case 'evade':
      label = 'Esquive';
      parts = skillPart(sheet, 'evasion');
      break;
    case 'stabilize': {
      const useParamedic = (sheet.skills.paramedic || 0) > (sheet.skills.firstaid || 0);
      label = 'Stabiliser un blessé';
      parts = skillPart(sheet, useParamedic ? 'paramedic' : 'firstaid');
      break;
    }
    case 'facedown':
      label = 'Face-à-face';
      parts = [
        { label: 'Sang-froid', value: sheet.stats.COOL || 0 },
        { label: 'Réputation', value: sheet.reputation || 0 },
      ];
      break;
    case 'role':
      label = `Capacité de rôle (${sheet.role})`;
      parts = [{ label: 'Rang', value: sheet.roleRank || 0 }];
      break;
    case 'attack': {
      weapon = sheet.weapons[action.weapon] || null;
      kind = weaponKind(action.kind || weapon?.kind);
      const autofire = action.mode === 'autofire' && kind?.autofire;
      const skillId = autofire ? 'autofire' : kind?.skill || 'handgun';
      const attackStat = kind?.stat || (kind && !kind.ranged ? 'DEX' : 'REF');
      const skill = skillById(skillId);
      label = `Attaque${weapon?.name ? ' — ' + weapon.name : ''}${autofire ? ' (tir automatique)' : ''}`;
      parts = [
        { label: statLabel(attackStat), value: sheet.stats[attackStat] || 0 },
        { label: skill[1], value: sheet.skills[skillId] || 0 },
      ];
      break;
    }
    case 'deathsave':
      return { type: 'deathsave', label: 'Sauvegarde contre la mort', target: sheet.stats.BODY || 0, parts: [] };
    default:
      throw new Error('Action inconnue');
  }

  const mods = [];
  const wound = woundState(sheet).level;
  if (wound === 'serious') mods.push({ label: 'Gravement blessé', value: -2 });
  if (wound === 'mortal') mods.push({ label: 'Mortellement blessé', value: -4 });
  if (options.aimed && action.type === 'attack' && action.mode !== 'autofire') mods.push({ label: 'Tir visé', value: -8 });
  for (let i = 0; i < (options.situational || 0); i++) mods.push({ label: 'Condition difficile', value: -2 });
  if (options.complementary) mods.push({ label: 'Compétence complémentaire', value: 1 });
  if (options.extraTime) mods.push({ label: 'Temps supplémentaire', value: 1 });
  const luck = Math.max(0, Math.min(options.luck || 0, sheet.luck || 0));
  if (luck) mods.push({ label: `Chance (${luck} pt${luck > 1 ? 's' : ''})`, value: luck });

  const base = [...parts, ...mods].reduce((sum, p) => sum + p.value, 0);
  return { type: action.type, label, parts, mods, base, luck, weapon, kind, mode: action.mode || 'single' };
}

/** DD de portée pour une arme et une tranche de distance (index de rangeBands). */
export function rangeDv(kind, band, mode = 'single') {
  if (!kind?.ranged) return null;
  if (mode === 'autofire' && kind.autofire) return autofireTable[kind.autofire.row][1][band] ?? null;
  return rangeTable[kind.range][1][band] ?? null;
}
export { rangeBands };

const d = (sides, random) => 1 + Math.floor(random() * sides);

/** Lance 1d10 avec critiques et compare au DD (le défenseur gagne les égalités). */
export function resolveCheck(check, dv, random = Math.random) {
  if (check.type === 'deathsave') {
    const roll = d(10, random);
    const penalty = Math.max(0, dv || 0);
    const target = check.target - penalty;
    const success = roll !== 10 && roll <= target;
    return { roll, extra: 0, total: roll, target, success, critical: null };
  }
  const first = d(10, random);
  let extra = 0;
  if (first === 10) extra = d(10, random);
  if (first === 1) extra = -d(10, random);
  const total = check.base + first + extra;
  const critical = first === 10 ? 'success' : first === 1 ? 'failure' : null;
  const hasDv = Number.isFinite(dv);
  return { roll: first, extra, total, critical, dv: hasDv ? dv : null, success: hasDv ? total > dv : null, margin: hasDv ? total - dv : null };
}

/** Lit une formule de dégâts comme « 3d6 » ou « 2d6+2 ». */
export function parseDamage(text) {
  const m = /^\s*(\d{1,2})\s*d\s*(\d{1,2})\s*([+-]\s*\d{1,3})?\s*$/i.exec(String(text || ''));
  if (!m) return null;
  return { count: Number(m[1]), sides: Number(m[2]), bonus: m[3] ? Number(m[3].replace(/\s/g, '')) : 0 };
}

/**
 * Dégâts : dés de l'arme (ou 2d6 × marge en tir automatique, plafonnée).
 * Blessure critique si au moins deux dés font 6.
 */
export function rollDamage(check, result, sheet, random = Math.random) {
  const kind = check.kind;
  let formula = check.weapon?.damage;
  if (kind?.id === 'brawl' || kind?.id === 'martial') formula = formula || brawlDamage(sheet.stats.BODY || 0);
  const autofire = check.mode === 'autofire' && kind?.autofire;
  const dice = autofire ? { count: 2, sides: 6, bonus: 0 } : parseDamage(formula);
  if (!dice) return null;
  const rolls = Array.from({ length: dice.count }, () => d(dice.sides, random));
  let total = rolls.reduce((a, b) => a + b, 0) + dice.bonus;
  let multiplier = 1;
  if (autofire) {
    multiplier = Math.max(1, Math.min(result.margin || 1, kind.autofire.cap));
    total *= multiplier;
  }
  const critical = dice.sides === 6 && rolls.filter(r => r === 6).length >= 2;
  return {
    formula: autofire ? `2d6 × ${multiplier}` : `${dice.count}d${dice.sides}${dice.bonus ? (dice.bonus > 0 ? '+' : '') + dice.bonus : ''}`,
    rolls,
    total,
    critical,
    halfArmor: kind?.id === 'melee',
    headshot: false,
  };
}

/** Phrase lisible du calcul, ex. « DEX 6 + Athlétisme 4 − 2 (Gravement blessé) ». */
export function formula(check) {
  const items = [...check.parts.map(p => `${p.label} ${p.value}`), ...check.mods.map(m => `${m.value >= 0 ? '+' : '−'} ${Math.abs(m.value)} (${m.label})`)];
  return items.join(' + ').replace(/\+ ([+−])/g, '$1');
}


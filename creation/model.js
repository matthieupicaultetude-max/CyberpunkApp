// Modèle pur de l'assistant de création (Cyberpunk RED, livre de base p. 42-118).
// Le brouillon est un objet simple, synchronisé sous fia-creation-<joueur>, transformé en fiche à la fin.
import { ROLES, SKILLS, STATS, emptySheet, maxHp, normalizeSheet } from '../red-rules.js';
import { CULTURES, GENERAL_LIFEPATH, ROLE_LIFEPATH, countFromRoll, tableVisible } from './lifepath.js';
import {
  BASIC_SKILLS, COMPLETE_CASH, COMPLETE_FASHION, CYBERWARE_PACKAGES, NATIVE_LANGUAGE_LEVEL, OUTFIT_PACKAGES,
  SKILL_POINTS, SKILL_TEMPLATES, START_ARMOR, START_CASH, STAT_POINTS, WEAPONS, WEAPON_PACKAGES,
} from './packages.js';
import { STAT_ORDER, STAT_TEMPLATES } from './stat-templates.js';

export const METHODS = [
  ['streetrat', 'Streetrat', 'Le plus rapide : un jet pour les caractéristiques, compétences et équipement fournis.'],
  ['edgerunner', 'Edgerunner', 'Un jet par caractéristique, 86 points à répartir sur les compétences du rôle.'],
  ['complete', 'Sur mesure', '62 points de caractéristiques, 86 de compétences, 3 350 eb d’achats avec le MJ.'],
];

export const STEPS = [
  ['method', 'Méthode'],
  ['role', 'Rôle'],
  ['life', 'Parcours'],
  ['rolelife', 'Métier'],
  ['stats', 'Caracs'],
  ['skills', 'Compétences'],
  ['gear', 'Équipement'],
  ['done', 'Fiche'],
];

export const d = (sides, random = Math.random) => 1 + Math.floor(random() * sides);

export function newDraft() {
  return { version: 1, step: 0, method: 'streetrat', role: '', handle: '', culture: '', language: '', life: {}, rolelife: {}, stats: null, statRoll: null, skills: null, picks: {} };
}

export function normalizeDraft(input) {
  const base = newDraft();
  if (!input || typeof input !== 'object') return base;
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  return {
    ...base,
    step: Math.min(STEPS.length - 1, Math.max(0, Math.trunc(Number(input.step)) || 0)),
    method: METHODS.some(([id]) => id === input.method) ? input.method : base.method,
    role: ROLES.some(([r]) => r === input.role) ? input.role : '',
    handle: String(input.handle ?? '').slice(0, 60),
    culture: String(input.culture ?? '').slice(0, 60),
    language: String(input.language ?? '').slice(0, 40),
    life: obj(input.life),
    rolelife: obj(input.rolelife),
    stats: input.stats && typeof input.stats === 'object' ? input.stats : null,
    statRoll: input.statRoll ?? null,
    skills: input.skills && typeof input.skills === 'object' ? input.skills : null,
    picks: obj(input.picks),
  };
}

/* ---------- Parcours de vie ---------- */

export const lifeTables = () => GENERAL_LIFEPATH.flatMap(s => s.tables);
export const roleTables = (role, answers = {}) => (ROLE_LIFEPATH[role] || []).filter(t => tableVisible(t, answers));

/** Tire une ligne d'une table ; renvoie { roll, value }. */
export function rollTable(table, random = Math.random) {
  if (table.choice) {
    const i = Math.floor(random() * table.options.length);
    return { roll: null, value: table.options[i] };
  }
  const roll = d(table.die, random);
  return { roll, value: table.options[roll - 1] };
}

/** Tire une sous-entrée (ami, ennemi, amour) : un résultat par sous-table. */
export function rollEach(table, random = Math.random) {
  return Object.fromEntries(table.each.map(sub => [sub.id, rollTable(sub, random).value]));
}

/** Tire le nombre d'amis / ennemis / amours (1d10 − 7) et leurs détails. */
export function rollCount(table, random = Math.random) {
  const roll = d(10, random);
  const list = Array.from({ length: countFromRoll(roll) }, () => rollEach(table, random));
  return { roll, value: list };
}

export function rollCulture(random = Math.random) {
  const roll = d(10, random);
  return { roll, culture: CULTURES[roll - 1][0] };
}

/** Lance tout le parcours général (et la culture si elle manque). */
export function rollAllLife(draft, random = Math.random) {
  if (!draft.culture) draft.culture = rollCulture(random).culture;
  const langs = CULTURES.find(([c]) => c === draft.culture)?.[1] || [];
  if (!langs.includes(draft.language)) draft.language = langs[Math.floor(random() * langs.length)] || '';
  for (const table of lifeTables()) {
    if (draft.life[table.id] !== undefined && draft.life[table.id] !== '') continue;
    draft.life[table.id] = table.count ? rollCount(table, random).value : rollTable(table, random).value;
  }
  return draft;
}

export function rollAllRoleLife(draft, random = Math.random) {
  // Les tables conditionnelles dépendent des réponses précédentes : on avance dans l'ordre.
  for (const table of ROLE_LIFEPATH[draft.role] || []) {
    if (!tableVisible(table, draft.rolelife)) continue;
    if (draft.rolelife[table.id]) continue;
    draft.rolelife[table.id] = rollTable(table, random).value;
  }
  return draft;
}

/** Parcours lisible : liste de [intitulé, texte] pour la fiche. */
export function lifepathEntries(draft) {
  const out = [];
  if (draft.culture) out.push(['Origine culturelle', draft.culture]);
  for (const table of lifeTables()) {
    const value = draft.life[table.id];
    if (table.count) {
      const list = Array.isArray(value) ? value : [];
      const one = table.label.replace(/s(\s|$)/g, '$1').replace(/x$/, '');
      if (!list.length) out.push([table.label, 'Aucun']);
      list.forEach((item, i) => {
        const text = table.each.map(sub => item?.[sub.id]).filter(Boolean).join(' · ');
        out.push([`${one} ${i + 1}`, text || '—']);
      });
    } else if (value) out.push([table.label, value]);
  }
  for (const table of roleTables(draft.role, draft.rolelife)) {
    if (draft.rolelife[table.id]) out.push([table.label, draft.rolelife[table.id]]);
  }
  return out;
}

/* ---------- Caractéristiques ---------- */

const statsFrom = values => Object.fromEntries(STAT_ORDER.map((id, i) => [id, values[i]]));

/** Streetrat : la ligne `roll` (1-10) du tableau du rôle. */
export const statsFromRow = (role, roll) => statsFrom(STAT_TEMPLATES[role][roll - 1]);

/** Edgerunner : un jet par colonne ; rolls[i] = 1-10 pour la caractéristique i. */
export const statsFromColumns = (role, rolls) => statsFrom(rolls.map((r, i) => STAT_TEMPLATES[role][r - 1][i]));

export const statTotal = stats => STAT_ORDER.reduce((sum, id) => sum + (Number(stats?.[id]) || 0), 0);

export const STAT_MIN = 2;
export const STAT_MAX = 8;

/** Point de départ « sur mesure » : 6 partout (2 points restent à placer). */
export const startCompleteStats = () => Object.fromEntries(STAT_ORDER.map(id => [id, 6]));

export function statProblems(draft) {
  const s = draft.stats;
  if (!s || STAT_ORDER.some(id => !Number.isFinite(Number(s[id])))) return ['Lancez ou répartissez les caractéristiques.'];
  if (draft.method !== 'complete') return [];
  const out = [];
  const left = STAT_POINTS - statTotal(s);
  if (left > 0) out.push(`Encore ${left} point${left > 1 ? 's' : ''} à répartir.`);
  if (left < 0) out.push(`${-left} point${left < -1 ? 's' : ''} de trop.`);
  if (STAT_ORDER.some(id => s[id] < STAT_MIN || s[id] > STAT_MAX)) out.push(`Chaque caractéristique va de ${STAT_MIN} à ${STAT_MAX}.`);
  return out;
}

/* ---------- Compétences ---------- */

const X2 = new Set(SKILLS.filter(s => s[3]).map(s => s[0]));
const BASIC = new Set(BASIC_SKILLS);

export const skillCost = (id, level) => (X2.has(id) ? 2 : 1) * level;
export const skillTotal = skills => Object.entries(skills || {}).reduce((sum, [id, lvl]) => (id === 'language' ? sum : sum + skillCost(id, Number(lvl) || 0)), 0);

/** Compétences modifiables selon la méthode. */
export function allowedSkills(method, role) {
  if (method === 'complete') return SKILLS.map(s => s[0]).filter(id => id !== 'language');
  return Object.keys(SKILL_TEMPLATES[role] || {});
}

export const skillMin = (method, id) => (BASIC.has(id) || method === 'edgerunner' ? 2 : 0);
export const SKILL_MAX = 6;

export const startSkills = role => ({ ...(SKILL_TEMPLATES[role] || {}) });

export function skillProblems(draft) {
  const skills = draft.skills;
  if (!skills) return ['Choisissez vos compétences.'];
  if (draft.method === 'streetrat') return [];
  const out = [];
  const left = SKILL_POINTS - skillTotal(skills);
  if (left > 0) out.push(`Encore ${left} point${left > 1 ? 's' : ''} à répartir.`);
  if (left < 0) out.push(`${-left} point${left < -1 ? 's' : ''} de trop.`);
  const allowed = allowedSkills(draft.method, draft.role);
  const bad = allowed.filter(id => {
    const lvl = Number(skills[id]) || 0;
    return lvl > SKILL_MAX || lvl < skillMin(draft.method, id);
  });
  if (bad.length) out.push(`Niveaux entre ${draft.method === 'edgerunner' ? 2 : '0 (2 pour les compétences de base)'} et ${SKILL_MAX}.`);
  if (Object.keys(skills).some(id => skills[id] > 0 && !allowed.includes(id))) out.push('Compétence hors de la liste du rôle.');
  return out;
}

/* ---------- Équipement ---------- */

export const optionsOf = entry => entry.split('|');

/** Les lignes de paquet à choix, pour l'écran Équipement. */
export function packageLines(role) {
  return [
    ['weapons', WEAPON_PACKAGES[role] || []],
    ['outfit', OUTFIT_PACKAGES[role] || []],
    ['cyber', CYBERWARE_PACKAGES[role]?.items || []],
  ];
}

export const pickOf = (draft, group, i) => Number(draft.picks?.[`${group}.${i}`]) || 0;
export const labelOf = entry => {
  if (!entry.startsWith('w:')) return entry;
  const w = WEAPONS[entry.slice(2)];
  return w ? `${w.name}${w.qty > 1 ? ` ×${w.qty}` : ''}` : entry;
};

export function resolveGear(draft) {
  if (draft.method === 'complete') return { weapons: [], gear: [], cyberware: [], loss: 0, cash: COMPLETE_CASH + COMPLETE_FASHION };
  const chosen = group => packageLines(draft.role).find(([g]) => g === group)[1].map((entry, i) => optionsOf(entry)[pickOf(draft, group, i)] ?? optionsOf(entry)[0]);
  const weapons = [];
  const gear = [];
  for (const item of [...chosen('weapons'), ...chosen('outfit')]) {
    if (item.startsWith('w:')) weapons.push({ ...WEAPONS[item.slice(2)], ammo: '', notes: '' });
    else gear.push(item);
  }
  const loss = CYBERWARE_PACKAGES[draft.role]?.loss || 0;
  const names = chosen('cyber');
  // La perte totale du paquet est répartie sur les implants (le reste sur le premier).
  const share = Math.floor(loss / Math.max(1, names.length));
  const cyberware = names.map((name, i) => ({ name, humanityLoss: share + (i === 0 ? loss - share * names.length : 0), notes: '' }));
  return { weapons, gear, cyberware, loss, cash: START_CASH };
}

/* ---------- Fiche finale ---------- */

export function draftProblems(draft) {
  const out = [];
  if (!draft.role) out.push('Choisissez un rôle.');
  out.push(...statProblems(draft), ...skillProblems(draft));
  return out;
}

/** Construit la fiche RED complète à partir du brouillon. */
export function buildSheet(draft, previous = null) {
  const sheet = emptySheet();
  sheet.handle = draft.handle || previous?.handle || '';
  sheet.role = draft.role;
  sheet.roleRank = 4;
  for (const [id] of STATS) sheet.stats[id] = Number(draft.stats[id]);
  for (const id of Object.keys(sheet.skills)) sheet.skills[id] = Number(draft.skills?.[id]) || 0;
  sheet.skills.language = NATIVE_LANGUAGE_LEVEL;
  const gear = resolveGear(draft);
  sheet.hp = maxHp(sheet.stats);
  sheet.humanity = sheet.stats.EMP * 10 - gear.loss;
  sheet.luck = sheet.stats.LUCK;
  if (draft.method !== 'complete') {
    sheet.armor = { head: { ...START_ARMOR }, body: { ...START_ARMOR } };
  }
  sheet.weapons = gear.weapons;
  sheet.cyberware = gear.cyberware;
  sheet.gear = draft.method === 'complete'
    ? `À acheter avec le MJ : ${COMPLETE_CASH} eb (armes, armure, équipement, cyberware) + ${COMPLETE_FASHION} eb de mode.`
    : gear.gear.join('\n');
  sheet.eurodollars = gear.cash;
  sheet.lifepath = { language: draft.language, entries: lifepathEntries(draft) };
  sheet.portrait = previous?.portrait || '';
  return normalizeSheet(sheet);
}

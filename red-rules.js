// Règles de base de Cyberpunk RED utilisées par la fiche (pures, testées sans navigateur).
import { GRENADES } from './battle/gear.js';

const GRENADE_IDS = GRENADES.map(g => g.id);

export const STATS = [
  ['INT', 'Intelligence'],
  ['REF', 'Réflexes'],
  ['DEX', 'Dextérité'],
  ['TECH', 'Technique'],
  ['COOL', 'Sang-froid'],
  ['WILL', 'Volonté'],
  ['LUCK', 'Chance'],
  ['MOVE', 'Mouvement'],
  ['BODY', 'Corps'],
  ['EMP', 'Empathie'],
];

export const ROLES = [
  ['Rockerboy', 'Impact charismatique'],
  ['Solo', 'Conscience du combat'],
  ['Netrunner', 'Interface'],
  ['Tech', 'Créateur (Maker)'],
  ['Medtech', 'Médecine'],
  ['Media', 'Crédibilité'],
  ['Exec', 'Esprit d’équipe'],
  ['Lawman', 'Renforts'],
  ['Fixer', 'Opérateur'],
  ['Nomad', 'Moto'],
];

// [identifiant, nom affiché, caractéristique, coût x2, compétence de base]
export const SKILL_GROUPS = [
  ['Perception', [
    ['concentration', 'Concentration', 'WILL', false, true],
    ['conceal', 'Dissimuler / révéler un objet', 'INT'],
    ['lipreading', 'Lire sur les lèvres', 'INT'],
    ['perception', 'Perception', 'INT', false, true],
    ['tracking', 'Pister', 'INT'],
  ]],
  ['Corps', [
    ['athletics', 'Athlétisme', 'DEX', false, true],
    ['contortionist', 'Contorsion', 'DEX'],
    ['dance', 'Danse', 'DEX'],
    ['endurance', 'Endurance', 'WILL'],
    ['resist', 'Résistance torture / drogues', 'WILL'],
    ['stealth', 'Discrétion', 'DEX', false, true],
  ]],
  ['Pilotage', [
    ['drive', 'Conduite (véhicule terrestre)', 'REF'],
    ['pilotair', 'Pilotage (véhicule aérien)', 'REF', true],
    ['pilotsea', 'Pilotage (véhicule marin)', 'REF'],
    ['riding', 'Équitation', 'REF'],
  ]],
  ['Éducation', [
    ['accounting', 'Comptabilité', 'INT'],
    ['animal', 'Dressage', 'INT'],
    ['bureaucracy', 'Bureaucratie', 'INT'],
    ['business', 'Affaires', 'INT'],
    ['composition', 'Composition', 'INT'],
    ['criminology', 'Criminologie', 'INT'],
    ['cryptography', 'Cryptographie', 'INT'],
    ['deduction', 'Déduction', 'INT'],
    ['education', 'Éducation', 'INT', false, true],
    ['gamble', 'Jeu', 'INT'],
    ['streetslang', 'Langue (argot des rues)', 'INT', false, true],
    ['language', 'Langue (autre)', 'INT'],
    ['library', 'Recherche documentaire', 'INT'],
    ['localexpert', 'Expert local (votre quartier)', 'INT', false, true],
    ['science', 'Science', 'INT'],
    ['tactics', 'Tactique', 'INT'],
    ['wilderness', 'Survie', 'INT'],
  ]],
  ['Combat', [
    ['brawling', 'Bagarre', 'DEX', false, true],
    ['evasion', 'Esquive', 'DEX', false, true],
    ['martialarts', 'Arts martiaux', 'DEX', true],
    ['melee', 'Armes de mêlée', 'DEX'],
  ]],
  ['Arts du spectacle', [
    ['acting', 'Comédie', 'COOL'],
    ['instrument', 'Jouer d’un instrument', 'TECH'],
  ]],
  ['Armes à distance', [
    ['archery', 'Archerie', 'REF'],
    ['autofire', 'Tir automatique', 'REF', true],
    ['handgun', 'Armes de poing', 'REF'],
    ['heavyweapons', 'Armes lourdes', 'REF', true],
    ['shoulderarms', 'Armes d’épaule', 'REF'],
  ]],
  ['Social', [
    ['bribery', 'Corruption', 'COOL'],
    ['conversation', 'Conversation', 'EMP', false, true],
    ['humanperception', 'Psychologie', 'EMP', false, true],
    ['interrogation', 'Interrogatoire', 'COOL'],
    ['persuasion', 'Persuasion', 'COOL', false, true],
    ['grooming', 'Soins personnels', 'COOL'],
    ['streetwise', 'Connaissance de la rue', 'COOL'],
    ['trading', 'Marchandage', 'COOL'],
    ['wardrobe', 'Garde-robe & style', 'COOL'],
  ]],
  ['Technique', [
    ['airtech', 'Tech véhicules aériens', 'TECH'],
    ['basictech', 'Tech de base', 'TECH'],
    ['cybertech', 'Cybertech', 'TECH'],
    ['demolitions', 'Démolition', 'TECH', true],
    ['electronics', 'Électronique / sécurité', 'TECH', true],
    ['firstaid', 'Premiers soins', 'TECH', false, true],
    ['forgery', 'Contrefaçon', 'TECH'],
    ['landtech', 'Tech véhicules terrestres', 'TECH'],
    ['paint', 'Peinture / dessin / sculpture', 'TECH'],
    ['paramedic', 'Secourisme avancé (paramedic)', 'TECH', true],
    ['photo', 'Photo / film', 'TECH'],
    ['picklock', 'Crochetage', 'TECH'],
    ['pickpocket', 'Vol à la tire', 'TECH'],
    ['seatech', 'Tech véhicules marins', 'TECH'],
    ['weaponstech', 'Armurerie', 'TECH'],
  ]],
];

export const SKILLS = SKILL_GROUPS.flatMap(([, skills]) => skills);

// Types d'arme reconnus par l'assistant de jet (voir roll-model.js).
export const WEAPON_KIND_IDS = ['handgun', 'smg', 'shotgun', 'assault', 'sniper', 'bow', 'thrown', 'grenade', 'rocket', 'melee', 'brawl', 'martial'];

// Opérations de progression gardées dans l'historique de la fiche.
export const PROGRESS_LIMIT = 60;

const clampInt = (value, min, max, fallback) => {
  const n = Math.trunc(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** PV max = 10 + 5 × (moyenne de CORPS et VOLONTÉ arrondie au supérieur). */
export function maxHp(stats) {
  return 10 + 5 * Math.ceil(((stats.BODY || 0) + (stats.WILL || 0)) / 2);
}

export function derived(sheet) {
  const hp = maxHp(sheet.stats);
  const maxHumanity = (sheet.stats.EMP || 0) * 10;
  const humanity = sheet.humanity ?? maxHumanity;
  return {
    maxHp: hp,
    seriouslyWounded: Math.ceil(hp / 2),
    deathSave: sheet.stats.BODY || 0,
    maxHumanity,
    // L'EMP actuelle baisse d'un point par tranche de 10 points d'Humanité perdus.
    currentEmp: Math.max(0, Math.floor(humanity / 10)),
    cyberwareLoss: sheet.cyberware.reduce((sum, c) => sum + (Number(c.humanityLoss) || 0), 0),
  };
}

/** Base d'un test : caractéristique + niveau de compétence. */
export function skillBase(sheet, skill) {
  const [id, , stat] = skill;
  return (sheet.stats[stat] || 0) + (sheet.skills[id] || 0);
}

/** État de santé selon les PV actuels. */
export function woundState(sheet) {
  const d = derived(sheet);
  if (sheet.hp <= 0) return { label: 'Mourant — jet de sauvegarde contre la mort', level: 'mortal' };
  if (sheet.hp < d.seriouslyWounded) return { label: 'Gravement blessé : −2 à toutes les actions', level: 'serious' };
  if (sheet.hp < d.maxHp) return { label: 'Légèrement blessé', level: 'light' };
  return { label: 'Indemne', level: 'ok' };
}

/**
 * Jet de compétence : 1d10 + base. Un 10 ajoute un second d10, un 1 retranche un second d10.
 * `random` renvoie un nombre dans [0, 1[ (injectable pour les tests).
 */
export function rollCheck(base, random = Math.random) {
  const d10 = () => 1 + Math.floor(random() * 10);
  const first = d10();
  let extra = 0;
  if (first === 10) extra = d10();
  if (first === 1) extra = -d10();
  return { first, extra, total: base + first + extra, critical: first === 10 ? 'success' : first === 1 ? 'failure' : null };
}

export function emptySheet() {
  const stats = Object.fromEntries(STATS.map(([id]) => [id, 5]));
  const skills = Object.fromEntries(SKILLS.map(([id, , , , basic]) => [id, basic ? 2 : 0]));
  const sheet = {
    format: 'fia-red-sheet',
    version: 1,
    handle: '',
    role: 'Solo',
    roleRank: 4,
    stats,
    skills,
    hp: 0,
    humanity: null,
    luck: 5,
    armor: { head: { name: '', sp: 0 }, body: { name: '', sp: 0 } },
    weapons: [],
    cyberware: [],
    gear: '',
    eurodollars: 0,
    reputation: 0,
    ip: 0,
    progress: [],
    injuries: '',
    notes: '',
    portrait: '',
    lifepath: { language: '', entries: [] },
  };
  sheet.hp = maxHp(stats);
  sheet.humanity = stats.EMP * 10;
  return sheet;
}

const text = (value, max) => String(value ?? '').slice(0, max);

/** Valide et complète une fiche (données reçues d'un autre appareil ou anciennes versions). */
export function normalizeSheet(input) {
  const base = emptySheet();
  if (!input || typeof input !== 'object') return base;
  const stats = Object.fromEntries(STATS.map(([id]) => [id, clampInt(input.stats?.[id], 0, 12, base.stats[id])]));
  const skills = Object.fromEntries(SKILLS.map(([id]) => [id, clampInt(input.skills?.[id], 0, 10, base.skills[id])]));
  const sheet = {
    ...base,
    handle: text(input.handle, 60),
    role: ROLES.some(([r]) => r === input.role) ? input.role : base.role,
    roleRank: clampInt(input.roleRank, 1, 10, base.roleRank),
    stats,
    skills,
    luck: clampInt(input.luck, 0, 12, stats.LUCK),
    armor: {
      head: { name: text(input.armor?.head?.name, 60), sp: clampInt(input.armor?.head?.sp, 0, 25, 0) },
      body: { name: text(input.armor?.body?.name, 60), sp: clampInt(input.armor?.body?.sp, 0, 25, 0) },
    },
    weapons: (Array.isArray(input.weapons) ? input.weapons : []).slice(0, 12).map(w => ({
      name: text(w?.name, 60),
      kind: WEAPON_KIND_IDS.includes(w?.kind) ? w.kind : '',
      damage: text(w?.damage, 20),
      rof: text(w?.rof, 6),
      ammo: text(w?.ammo, 20),
      notes: text(w?.notes, 200),
      // Grenade à lancer : type (munitions spéciales p. 344-346) et nombre restant.
      ...(w?.kind === 'thrown' ? { grenade: GRENADE_IDS.includes(w?.grenade) ? w.grenade : 'explosive', qty: clampInt(w?.qty, 0, 20, 1) } : {}),
    })),
    cyberware: (Array.isArray(input.cyberware) ? input.cyberware : []).slice(0, 30).map(c => ({
      name: text(c?.name, 60),
      humanityLoss: clampInt(c?.humanityLoss, 0, 60, 0),
      notes: text(c?.notes, 200),
    })),
    gear: text(input.gear, 5000),
    eurodollars: clampInt(input.eurodollars, 0, 1e9, 0),
    reputation: clampInt(input.reputation, 0, 10, 0),
    ip: clampInt(input.ip, 0, 1e5, 0),
    // Historique des gains et achats de points d'amélioration (voir progression.js).
    progress: (Array.isArray(input.progress) ? input.progress : [])
      .filter(
        p =>
          p?.kind === 'award' ||
          (p?.kind === 'skill' && SKILLS.some(([id]) => id === p.id)) ||
          (p?.kind === 'role' && ROLES.some(([r]) => r === p.id))
      )
      .slice(-PROGRESS_LIMIT)
      .map(p => ({ at: clampInt(p.at, 0, 1e14, 0), kind: p.kind, id: p.kind === 'award' ? '' : p.id, to: clampInt(p.to, 0, 10, 0), pts: clampInt(p.pts, 0, 1e5, 0) })),
    injuries: text(input.injuries, 2000),
    notes: text(input.notes, 10000),
    // Portrait : petite image JPEG en data URL (redimensionnée à l'envoi).
    portrait: /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(input.portrait || '') && input.portrait.length < 200000 ? input.portrait : '',
    lifepath: {
      language: text(input.lifepath?.language, 40),
      entries: (Array.isArray(input.lifepath?.entries) ? input.lifepath.entries : [])
        .slice(0, 80)
        .filter(e => Array.isArray(e))
        .map(([label, value]) => [text(label, 80), text(value, 400)]),
    },
  };
  const hp = maxHp(stats);
  sheet.hp = clampInt(input.hp, -50, hp, hp);
  sheet.humanity = clampInt(input.humanity, 0, stats.EMP * 10, stats.EMP * 10);
  return sheet;
}

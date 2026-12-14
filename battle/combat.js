// Simulation de combat sur la battlemap (règles RED, chapitre Friday Night Firefight).
// Pur et testé : profils de PNJ du livre, fiche rapide d'un combattant, aperçu et résolution d'une attaque.
import { derived } from '../red-rules.js';
import { brawlDamage, buildCheck, parseDamage, rangeDv, weaponKind } from '../roll-model.js';
import { rangeBands } from '../rules-data.js';

const METERS_PER_CELL = 2; // 1 case = 2 m (livre de base)

// Mooks, lieutenants et mini-boss du livre de base (p. 412-415). Les bases d'attaque incluent car. + compétence.
const w = (name, kind, damage, base, autofire) => ({ name, kind, damage, base, ...(autofire ? { autofire } : {}) });
export const NPC_PRESETS = [
  { id: 'boosterganger', name: 'Boosterganger', tier: 'Mook', hp: 20, sp: 4, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, weapons: [w('Pistolet très lourd (médiocre)', 'handgun', '4d6', 12), w('Rippers', 'melee', '2d6', 11)] },
  { id: 'roadganger', name: 'Road Ganger', tier: 'Mook', hp: 25, sp: 4, move: 3, ref: 6, dex: 4, body: 3, evasion: 6, brawl: 6, weapons: [w('Pistolet très lourd', 'handgun', '4d6', 10), w('Arbalète', 'bow', '4d6', 10), w('Arme de mêlée légère', 'melee', '1d6', 8)] },
  { id: 'operative', name: 'Agent de sécurité', tier: 'Mook', hp: 30, sp: 7, move: 3, ref: 7, dex: 4, body: 5, evasion: 6, brawl: 6, weapons: [w('Fusil d’assaut (médiocre)', 'assault', '5d6', 10, 10), w('Pistolet très lourd', 'handgun', '4d6', 10), w('Arme de mêlée moyenne', 'melee', '2d6', 6)] },
  { id: 'bodyguard', name: 'Garde du corps', tier: 'Mook', hp: 35, sp: 7, move: 4, ref: 6, dex: 5, body: 6, evasion: 7, brawl: 11, weapons: [w('Fusil à pompe (médiocre)', 'shotgun', '5d6', 10), w('Pistolet très lourd', 'handgun', '4d6', 10)] },
  { id: 'netrunner', name: 'Netrunner', tier: 'Lieutenant', hp: 30, sp: 11, move: 5, ref: 5, dex: 4, body: 3, evasion: 6, brawl: 6, weapons: [w('Pistolet très lourd', 'handgun', '4d6', 10)] },
  { id: 'reclaimer', name: 'Chef reclaimer', tier: 'Lieutenant', hp: 40, sp: 11, move: 4, ref: 6, dex: 6, body: 6, evasion: 8, brawl: 8, weapons: [w('Fusil à pompe', 'shotgun', '5d6', 10), w('Pistolet lourd', 'handgun', '3d6', 10), w('Arme de mêlée lourde', 'melee', '3d6', 10)] },
  { id: 'officer', name: 'Officier de sécurité', tier: 'Lieutenant', hp: 40, sp: 13, move: 4, ref: 6, dex: 4, body: 7, evasion: 8, brawl: 8, weapons: [w('Fusil d’assaut', 'assault', '5d6', 8, 10), w('Pistolet très lourd', 'handgun', '4d6', 8), w('Arme de mêlée moyenne', 'melee', '2d6', 8)] },
  { id: 'outrider', name: 'Outrider', tier: 'Mini-boss', hp: 40, sp: 11, move: 6, ref: 8, dex: 8, body: 6, evasion: 14, brawl: 14, weapons: [w('Fusil d’assaut', 'assault', '5d6', 14, 12), w('Pistolet très lourd', 'handgun', '4d6', 14), w('Arme de mêlée légère', 'melee', '1d6', 12)] },
];
export const presetById = id => NPC_PRESETS.find(p => p.id === id) || NPC_PRESETS[0];

const int = (v, min, max, d) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

/** État de combat d'un PNJ (stocké sur son jeton) : profil du livre + PV et armure actuels. */
export function normalizeProfile(input) {
  const preset = presetById(input?.preset);
  return {
    preset: preset.id,
    hp: int(input?.hp, -50, preset.hp, preset.hp),
    spHead: int(input?.spHead, 0, 25, preset.sp),
    spBody: int(input?.spBody, 0, 25, preset.sp),
  };
}

/** Malus de blessure d'un combattant. */
function woundOf(hp, maxHp) {
  if (hp <= 0) return { level: 'mortal', label: 'À terre', mod: -4 };
  if (hp < Math.ceil(maxHp / 2)) return { level: 'serious', label: 'Gravement blessé', mod: -2 };
  if (hp < maxHp) return { level: 'light', label: 'Blessé', mod: 0 };
  return { level: 'ok', label: 'Indemne', mod: 0 };
}

/** Fiche rapide d'un personnage joueur. */
export function fromSheet(id, sheet, color) {
  const d = derived(sheet);
  const wound = woundOf(sheet.hp, d.maxHp);
  const weapons = sheet.weapons.map((weapon, i) => {
    const kind = weaponKind(weapon.kind);
    const check = buildCheck(sheet, { type: 'attack', weapon: i });
    const auto = kind?.autofire ? buildCheck(sheet, { type: 'attack', weapon: i, mode: 'autofire' }).base : null;
    return { name: weapon.name || 'Arme', kind: kind?.id || 'handgun', damage: weapon.damage, base: check.base, ...(auto !== null ? { autofire: auto } : {}) };
  });
  const brawl = buildCheck(sheet, { type: 'attack', kind: 'brawl' }).base;
  weapons.push({ name: 'Mains nues', kind: 'brawl', damage: brawlDamage(sheet.stats.BODY || 0), base: brawl });
  return {
    id, player: true, color, name: sheet.handle || id.toUpperCase(), role: sheet.role,
    hp: sheet.hp, maxHp: d.maxHp, spHead: sheet.armor.head.sp, spBody: sheet.armor.body.sp,
    move: sheet.stats.MOVE || 0, ref: sheet.stats.REF || 0,
    evasion: (sheet.stats.DEX || 0) + (sheet.skills.evasion || 0) + wound.mod,
    wound,
    weapons,
  };
}

/** Fiche rapide d'un PNJ. */
export function fromProfile(token) {
  const profile = normalizeProfile(token.profile);
  const preset = presetById(profile.preset);
  const wound = woundOf(profile.hp, preset.hp);
  const weapons = [...preset.weapons, { name: 'Mains nues', kind: 'brawl', damage: brawlDamage(preset.body), base: preset.brawl }].map(x => ({
    ...x,
    base: x.base + wound.mod,
    ...(x.autofire ? { autofire: x.autofire + wound.mod } : {}),
  }));
  return {
    id: token.id, player: false, color: token.color, name: token.label || preset.name, role: `${preset.name} · ${preset.tier}`,
    hp: profile.hp, maxHp: preset.hp, spHead: profile.spHead, spBody: profile.spBody,
    move: preset.move, ref: preset.ref, evasion: preset.evasion + wound.mod, wound, weapons,
  };
}

/** Tranche de portée (index de rangeBands) pour une distance en mètres. */
export function bandFor(meters) {
  const uppers = rangeBands.map(b => Number(b.split('–')[1]));
  const i = uppers.findIndex(u => meters <= u);
  return i === -1 ? null : i;
}

/** Aperçu d'une attaque : distance, DD ou esquive adverse, base d'attaque. */
export function attackPreview(attacker, weaponIndex, target, cells, mode = 'single') {
  const weapon = attacker.weapons[weaponIndex];
  const kind = weaponKind(weapon?.kind);
  const meters = cells * METERS_PER_CELL;
  const autofire = mode === 'autofire' && kind?.autofire && weapon.autofire !== undefined;
  const base = autofire ? weapon.autofire : weapon.base;
  if (!kind?.ranged) {
    // Mêlée et bagarre : au contact ; le défenseur oppose DEX + Esquive + 1d10.
    if (cells > 1) return { weapon, kind, base, meters, cells, ok: false, reason: 'Trop loin : la mêlée se fait au contact.' };
    return { weapon, kind, base, meters, cells, ok: true, opposed: true, defense: target.evasion, mode: 'single' };
  }
  const band = bandFor(meters);
  const dv = band === null ? null : rangeDv(kind, band, autofire ? 'autofire' : 'single');
  if (dv === null) return { weapon, kind, base, meters, cells, ok: false, reason: 'Hors de portée.' };
  return { weapon, kind, base, meters, cells, ok: true, dv, band: rangeBands[band], mode: autofire ? 'autofire' : 'single', dodge: target.ref >= 8 };
}

const die = (sides, random) => 1 + Math.floor(random() * sides);
function d10(random) {
  const first = die(10, random);
  const extra = first === 10 ? die(10, random) : first === 1 ? -die(10, random) : 0;
  return { first, extra, total: first + extra };
}

/** Résout l'attaque : jet, défense, dégâts, armure (moitié en mêlée), blessure critique. */
export function resolveAttack(preview, target, random = Math.random) {
  const atk = d10(random);
  const total = preview.base + atk.total;
  let dv = preview.dv;
  let defense = null;
  if (preview.opposed) {
    defense = d10(random);
    dv = preview.defense + defense.total;
  }
  const hit = total > dv;
  const result = { roll: atk, total, dv, defense, hit };
  if (!hit) return result;
  const autofire = preview.mode === 'autofire';
  const dice = autofire ? { count: 2, sides: 6, bonus: 0 } : parseDamage(preview.weapon.damage) || { count: 1, sides: 6, bonus: 0 };
  const rolls = Array.from({ length: dice.count }, () => die(dice.sides, random));
  let damage = rolls.reduce((a, b) => a + b, 0) + dice.bonus;
  let multiplier = 1;
  if (autofire) {
    multiplier = Math.max(1, Math.min(total - dv, preview.kind.autofire.cap));
    damage *= multiplier;
  }
  const melee = preview.kind?.id === 'melee';
  const sp = melee ? Math.ceil(target.spBody / 2) : target.spBody;
  const through = Math.max(0, damage - sp);
  const critical = dice.sides === 6 && rolls.filter(r => r === 6).length >= 2;
  return { ...result, rolls, multiplier, damage, sp, through, critical, hpLoss: through + (critical ? 5 : 0), ablate: through > 0 ? 1 : 0 };
}

/** Phrase de résultat pour l'affichage et le journal. */
export function attackSummary(preview, res) {
  const vs = preview.opposed ? `esquive ${res.dv}` : `DD ${res.dv}`;
  const roll = `${preview.base} + d10 (${res.roll.first}${res.roll.extra ? (res.roll.extra > 0 ? ' +' : ' ') + res.roll.extra : ''}) = ${res.total} contre ${vs}`;
  if (!res.hit) return { outcome: 'échec', text: `${roll} · Raté` };
  const dmg = `${preview.mode === 'autofire' ? `2d6 × ${res.multiplier}` : preview.weapon.damage} = ${res.damage} − PA ${res.sp} = ${res.through}${res.critical ? ' + 5 (blessure critique)' : ''}`;
  return { outcome: 'réussite', text: `${roll} · Touché : ${dmg}` };
}

/* ---------- Zones à l'écran et ordre du tour ---------- */

/** Dernière case de chaque tranche de portée (0–6 m = 3 cases, 7–12 m = 6 cases…). */
export const BAND_CELLS = rangeBands.map(b => Math.floor(Number(b.split('–')[1]) / METERS_PER_CELL));

/** Anneaux de portée d'une arme : [{ min, max, dv }] en cases ; la mêlée n'a qu'un anneau au contact. */
export function rangeRings(weapon, mode = 'single') {
  const kind = weaponKind(weapon?.kind);
  if (!kind?.ranged) return [{ min: 1, max: 1, dv: null, melee: true }];
  const autofire = mode === 'autofire' && kind.autofire && weapon.autofire !== undefined;
  return BAND_CELLS.map((max, i) => ({ min: i === 0 ? 1 : BAND_CELLS[i - 1] + 1, max, dv: rangeDv(kind, i, autofire ? 'autofire' : 'single') })).filter(r => r.dv !== null);
}

/** Couleur d'un DD : vert (facile) → rouge (très difficile). */
export function dvColor(dv) {
  if (dv === null || dv === undefined) return '#9a9a94';
  if (dv <= 13) return '#3ddc84';
  if (dv <= 15) return '#c8ff3d';
  if (dv <= 17) return '#ffd23d';
  if (dv <= 20) return '#ff9f3d';
  if (dv <= 25) return '#ff6b3d';
  return '#ff3d5a';
}

/** Déplacement : marche = MOVE cases (action de mouvement), course = 2 × MOVE (mouvement + action Courir). */
export const moveZones = move => ({ walk: move, run: move * 2 });

export function movePace(cells, move) {
  if (cells <= move) return 'marche';
  if (cells <= move * 2) return 'course';
  return 'trop loin';
}

/** Initiative RED : REF + 1d10 (critiques compris) ; égalité départagée par REF. */
export function rollInitiative(fighters, random = Math.random) {
  return fighters
    .map(f => {
      const roll = d10(random);
      return { id: f.id, init: f.ref + roll.total, ref: f.ref };
    })
    .sort((a, b) => b.init - a.init || b.ref - a.ref);
}

export function normalizeInit(input) {
  const order = (Array.isArray(input?.order) ? input.order : [])
    .filter(e => e && typeof e.id === 'string')
    .slice(0, 40)
    .map(e => ({ id: e.id.slice(0, 20), init: int(e.init, -20, 60, 0), ref: int(e.ref, 0, 20, 0) }));
  return { round: int(input?.round, 1, 999, 1), current: order.length ? int(input?.current, 0, order.length - 1, 0) : 0, order };
}

/** Passe au personnage suivant (nouveau round après le dernier). */
export function nextTurn(init) {
  if (!init.order.length) return init;
  const current = init.current + 1;
  return current >= init.order.length ? { ...init, current: 0, round: init.round + 1 } : { ...init, current };
}

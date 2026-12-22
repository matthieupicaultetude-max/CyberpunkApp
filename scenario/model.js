// Préparation de scénario (MJ) : actes, scènes et éléments posés dessus (PNJ, carte, ambiance, lieu).
// Règles pures, testées sans navigateur. Tout est du texte léger sous une seule clé synchronisée :
// les images restent dans la bibliothèque de PNJ et les presets de la battlemap, on ne garde que leur identifiant.
import { normalizeProfile } from '../battle/combat.js';
import { TOKEN_COLORS, emptyMap, freeCellNear, grid, normalizeMap } from '../battle/model.js';
import { bestiaryById, countFor, encounterById } from '../bestiary/data.js';
import { MAX_TOKENS } from '../bestiary/deploy.js';

export const SCENARIO_KEY = 'fia-scenario-v1';
export const MAX_SCENARIOS = 20;
export const MAX_ACTS = 12;
export const MAX_SCENES = 40; // par acte
export const MAX_NPCS = 20; // lignes de PNJ par scène
export const MAX_QTY = 12;
export const BLANK_MAP = 'blank'; // « Grille vide »

export const TYPES = [
  { id: 'talk', icon: '💬', label: 'Dialogue' },
  { id: 'fight', icon: '⚔', label: 'Combat' },
  { id: 'clue', icon: '🔍', label: 'Enquête' },
  { id: 'stealth', icon: '🌙', label: 'Infiltration' },
  { id: 'net', icon: '⌬', label: 'Netrun' },
];
export const typeById = id => TYPES.find(t => t.id === id) || TYPES[0];

const clip = (v, n) => String(v ?? '').slice(0, n);
const cleanId = v => clip(v, 80).replace(/[^\w.:-]/g, '');
const int = (v, min, max, d) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};
const list = v => (Array.isArray(v) ? v : []);

let seq = 0;
export const newId = (prefix = 's') => `${prefix}${Date.now().toString(36)}${(seq++ % 1296).toString(36).padStart(2, '0')}`;

/** `src` : « b » = bestiaire, « c » = contact de la bibliothèque PNJ. `pos[i]` = case du i-ème exemplaire, ou null. */
function normalizeNpc(n) {
  const ref = cleanId(n?.ref);
  if (!ref) return null;
  const src = n.src === 'c' ? 'c' : 'b';
  if (src === 'b' && !bestiaryById(ref)) return null;
  const qty = int(n.qty, 1, MAX_QTY, 1);
  const pos = Array.from({ length: qty }, (_, i) => {
    const p = list(n.pos)[i];
    return p && Number.isFinite(p.col) && Number.isFinite(p.row) ? { col: int(p.col, 0, 200, 0), row: int(p.row, 0, 200, 0) } : null;
  });
  return {
    id: cleanId(n.id) || newId('p'),
    src,
    ref,
    label: clip(n.label, 60).trim() || bestiaryById(ref)?.name || 'PNJ',
    qty,
    pos,
    ...(src === 'c' ? { profile: bestiaryById(n.profile) ? n.profile : 'local' } : {}),
  };
}

export function normalizeScene(s) {
  return {
    id: cleanId(s?.id) || newId('s'),
    title: clip(s?.title, 80),
    type: typeById(s?.type).id,
    read: clip(s?.read, 4000),
    notes: clip(s?.notes, 8000),
    place: cleanId(s?.place),
    ambiance: cleanId(s?.ambiance),
    map: cleanId(s?.map),
    played: !!s?.played,
    npcs: list(s?.npcs).map(normalizeNpc).filter(Boolean).slice(0, MAX_NPCS),
  };
}

const normalizeAct = (a, i) => ({
  id: cleanId(a?.id) || newId('a'),
  name: clip(a?.name, 40) || `Acte ${i + 1}`,
  scenes: list(a?.scenes).slice(0, MAX_SCENES).map(normalizeScene),
});

export function normalizeScenario(s) {
  const acts = list(s?.acts).slice(0, MAX_ACTS).map(normalizeAct);
  return {
    id: cleanId(s?.id) || newId('x'),
    name: clip(s?.name, 60),
    live: cleanId(s?.live),
    acts: acts.length ? acts : [normalizeAct(null, 0)],
  };
}

/** Tous les scénarios du MJ, dont un ouvert (`current`). Il y en a toujours au moins un. */
export function normalizeStore(input) {
  const all = list(input?.list).slice(0, MAX_SCENARIOS).map(normalizeScenario);
  // Identifiants fixes : tant que rien n'est enregistré, deux lectures doivent désigner le même acte.
  if (!all.length) all.push(normalizeScenario({ id: 'x0', name: 'Mon scénario', acts: [{ id: 'a0' }] }));
  return { current: all.some(s => s.id === input?.current) ? input.current : all[0].id, list: all };
}

export const currentScenario = store => store.list.find(s => s.id === store.current) || store.list[0];

export function findScene(scenario, id) {
  for (const act of scenario.acts) {
    const index = act.scenes.findIndex(s => s.id === id);
    if (index >= 0) return { act, scene: act.scenes[index], index };
  }
  return null;
}

// Les opérations ci-dessous modifient le scénario reçu (une copie fraîche lue du stockage).

export function addAct(scenario) {
  if (scenario.acts.length >= MAX_ACTS) return null;
  const act = normalizeAct(null, scenario.acts.length);
  scenario.acts.push(act);
  return act;
}

export function addScene(scenario, actId, data = {}, index = Infinity) {
  const act = scenario.acts.find(a => a.id === actId);
  if (!act || act.scenes.length >= MAX_SCENES) return null;
  const scene = normalizeScene({ ...data, id: newId('s') });
  act.scenes.splice(index, 0, scene);
  return scene;
}

/** Supprime un acte et ses scènes ; le scénario garde toujours un acte. */
export function removeAct(scenario, actId) {
  scenario.acts = scenario.acts.filter(a => a.id !== actId);
  if (!scenario.acts.length) addAct(scenario);
}

export function removeScene(scenario, sceneId) {
  const at = findScene(scenario, sceneId);
  if (at) at.act.scenes.splice(at.index, 1);
  if (scenario.live === sceneId) scenario.live = '';
}

/** Déplace une scène ; `index` compte les scènes de l'acte d'arrivée sans la scène déplacée. */
export function moveScene(scenario, sceneId, actId, index = Infinity) {
  const from = findScene(scenario, sceneId);
  const to = scenario.acts.find(a => a.id === actId);
  if (!from || !to || (to !== from.act && to.scenes.length >= MAX_SCENES)) return false;
  from.act.scenes.splice(from.index, 1);
  to.scenes.splice(index, 0, from.scene);
  return true;
}

/** Déplace un acte ; `index` compte les actes sans celui déplacé. */
export function moveAct(scenario, actId, index) {
  const i = scenario.acts.findIndex(a => a.id === actId);
  if (i < 0) return false;
  const [act] = scenario.acts.splice(i, 1);
  scenario.acts.splice(index, 0, act);
  return true;
}

/** Ajoute des exemplaires d'un PNJ ; une seconde pose du même PNJ augmente son nombre. */
export function addNpc(scene, { src, ref, label, profile }, qty = 1, cell = null) {
  let npc = scene.npcs.find(n => n.src === src && n.ref === ref);
  if (npc) {
    const next = Math.min(MAX_QTY, npc.qty + qty);
    if (next === npc.qty) return null;
    while (npc.pos.length < next) npc.pos.push(null);
    npc.qty = next;
  } else {
    npc = scene.npcs.length < MAX_NPCS && normalizeNpc({ src, ref, label, profile, qty });
    if (!npc) return null;
    scene.npcs.push(npc);
  }
  if (cell) npc.pos[npc.qty - 1] = { col: cell.col, row: cell.row };
  return npc;
}

/** Change le nombre d'exemplaires ; en retirer enlève d'abord ceux qui ne sont pas placés sur la carte. */
export function setQty(npc, qty) {
  const next = int(qty, 1, MAX_QTY, npc.qty);
  while (npc.pos.length > next) {
    const free = npc.pos.lastIndexOf(null);
    npc.pos.splice(free >= 0 ? free : npc.pos.length - 1, 1);
  }
  while (npc.pos.length < next) npc.pos.push(null);
  npc.qty = next;
}

/** Retire un seul exemplaire (jeton), ou la ligne s'il n'en restait qu'un. */
export function removeOne(scene, npcId, i) {
  const npc = scene.npcs.find(n => n.id === npcId);
  if (!npc) return;
  if (npc.qty <= 1) scene.npcs = scene.npcs.filter(n => n !== npc);
  else {
    npc.pos.splice(i, 1);
    npc.qty--;
  }
}

/** Passe un groupe de PNJ d'une scène à une autre (les places sur la carte ne suivent pas). */
export function moveNpc(scenario, fromId, npcId, toId) {
  const from = findScene(scenario, fromId)?.scene;
  const to = findScene(scenario, toId)?.scene;
  const npc = from?.npcs.find(n => n.id === npcId);
  if (!npc || !to || from === to || !addNpc(to, npc, npc.qty)) return false;
  from.npcs = from.npcs.filter(n => n !== npc);
  return true;
}

/** Change la carte : les places déjà données n'ont plus de sens. */
export function setMap(scene, map) {
  if (scene.map === map) return;
  scene.map = map;
  for (const n of scene.npcs) n.pos = n.pos.map(() => null);
}

/**
 * Pose un élément de la bibliothèque sur une scène.
 * item = { type: 'npc'|'enc'|'map'|'amb'|'place', ref, src?, label? } ; `cell` = case de la carte (PNJ).
 */
export function applyItem(scene, item, { players = 2, cell = null } = {}) {
  if (item.type === 'npc') return !!addNpc(scene, item, 1, cell);
  if (item.type === 'enc') {
    const members = encounterById(item.ref)?.members || [];
    return members.map(m => addNpc(scene, { src: 'b', ref: m.id }, countFor(m.n, players))).some(Boolean);
  }
  if (item.type === 'map') setMap(scene, item.ref);
  else if (item.type === 'amb') scene.ambiance = item.ref;
  else if (item.type === 'place') scene.place = item.ref;
  else return false;
  return true;
}

/** Scène créée en lâchant un élément dans un acte : elle prend son nom (sauf une ambiance ou une grille vide). */
export function sceneFromItem(item, options) {
  const scene = normalizeScene({ title: item.ref === BLANK_MAP ? '' : item.label, type: item.type === 'enc' ? 'fight' : 'talk' });
  applyItem(scene, item, options);
  return scene;
}

export const npcCount = scene => scene.npcs.reduce((n, x) => n + x.qty, 0);

/** Marque la scène comme en cours ; la précédente devient jouée. */
export function setLiveScene(scenario, sceneId) {
  const prev = scenario.live && scenario.live !== sceneId && findScene(scenario, scenario.live)?.scene;
  if (prev) prev.played = true;
  scenario.live = sceneId;
  const next = findScene(scenario, sceneId)?.scene;
  if (next) next.played = false;
}

/**
 * Battlemap de la scène. Avec une carte : elle remplace la table. Sans carte : les PNJ rejoignent la table actuelle.
 * `preset` = contenu du preset choisi, `contacts` = bibliothèque PNJ (portraits).
 */
export function buildTable(scene, { preset = null, table = null, positions = {}, contacts = [], hidden = true, seed = Date.now() } = {}) {
  const map = scene.map === BLANK_MAP ? emptyMap() : normalizeMap(scene.map ? preset : table);
  const g = grid(map);
  const center = { col: Math.floor(g.cols / 2), row: Math.floor(g.rows / 2) };
  const wanted = scene.npcs.flatMap(npc => npc.pos.map((cell, i) => ({ npc, cell, i })));
  // Les places choisies d'abord, puis les autres au centre.
  wanted.sort((a, b) => !a.cell - !b.cell);
  const room = Math.max(0, MAX_TOKENS - map.tokens.length);
  wanted.slice(0, room).forEach(({ npc, cell, i }, k) => {
    const contact = npc.src === 'c' ? contacts.find(c => c.id === npc.ref) : null;
    const preset = bestiaryById(npc.src === 'c' ? npc.profile : npc.ref);
    const suffix = npc.qty > 1 ? ` ${i + 1}` : '';
    const portrait = contact?.portrait;
    map.tokens.push({
      id: `n${(seed + k).toString(36)}`.slice(0, 20),
      kind: 'npc',
      label: npc.label.slice(0, 24 - suffix.length) + suffix,
      color: preset.tier === 'Civil' ? TOKEN_COLORS[1] : TOKEN_COLORS[0],
      ...freeCellNear(map, positions, cell ? { col: Math.min(cell.col, g.cols - 1), row: Math.min(cell.row, g.rows - 1) } : center),
      hidden,
      profile: normalizeProfile({ preset: preset.id }),
      ...(/^data:image\/(jpeg|png|webp);base64,/.test(portrait || '') && portrait.length < 150000 ? { portrait } : {}),
    });
  });
  return { map, added: Math.min(room, wanted.length), skipped: Math.max(0, wanted.length - room) };
}

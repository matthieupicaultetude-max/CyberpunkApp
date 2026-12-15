// Onglet Battlemap : carte quadrillée déposée par le MJ, jetons synchronisés, distances et portée de mouvement.
import './table.css';
import { loadSheet, sheetKey } from '../red-sheet.js';
import { normalizeSheet } from '../red-rules.js';
import { LOG_KEY, readLog } from '../roll-assistant.js';
import { ROLL_MS, addFx, blastFx, dieHtml, firstSeen, fxSvg, reveal, screenShake, shakeStyle, shotFx, spinDice } from './fx.js';
import { weaponKind } from '../roll-model.js';
import {
  NPC_PRESETS, attackPreview, quickAttack, attackSummary, blastPreview, dvColor, fromProfile, fromSheet, movePace, moveZones, normalizeProfile,
  presetById, rangeRings, resolveAttack,
} from './combat.js';
import { CONDITIONS, addCondition, addSmoke, boost, canAct, canAttack, spendAttack, conditionsOf, currentId as turnOf, endTurn, hasCondition, removeCondition, wake, extinguish, holdTriggers, ignite, inSmoke, normalizeCombat, run as runAction, spendAction, spendMove, startCombat } from './turn.js';
import { AIMS, GRENADES, blastCells, grenadeById, inBlast, resolveBlast, scatter } from './gear.js';
import { lineCells } from './cover.js';
import { loadNPCs } from '../npc-ui.js';
import { CATEGORIES, ENCOUNTERS, countFor, encounterById, encounterRoster } from '../bestiary/data.js';
import { addToMap } from '../bestiary/deploy.js';
import { onPortraitReady, portraitUrl } from '../bestiary/portrait.js';
import { MAX_PRESETS, PRESETS_KEY, makePreset, normalizePresetIndex, presetKey, presetToMap, removePreset } from './presets.js';
import { COVER_TYPES, blockingCover, coverAt, coverType, damageCover, intact } from './cover.js';
import {
  MAP_KEY, PLAYERS, PLAYER_COLORS, TOKEN_COLORS, cellAt, cellCenter, cellSize, distance, distanceLabel, freeCellNear, grid,
  initials, normalizeMap, normalizePos, occupied, posKey, visibleTokens,
} from './model.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const read = key => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};
const loadMap = () => normalizeMap(read(MAP_KEY));
const saveMap = map => localStorage.setItem(MAP_KEY, JSON.stringify(map));
const INIT_KEY = 'fia-table-init-v1';
const loadInit = () => normalizeCombat(read(INIT_KEY));
const saveInit = init => localStorage.setItem(INIT_KEY, JSON.stringify(normalizeCombat(init)));
const loadPositions = map => Object.fromEntries(PLAYERS.map(p => [p, normalizePos(read(posKey(p)), map)]));

// État d'affichage propre à l'appareil (zoom, sélection, outil).
const ui = { encounter: false, encId: ENCOUNTERS[0].id, encPlayers: 2, encHidden: true, view: null, selected: '', tool: '', placing: false, settings: false, presets: false, presetName: '', attack: null, bubble: null, decor: false, brush: '', cover: '', ending: false, pending: null, reaction: null, flash: '' };

// Affichage des décors : réglage propre à l'appareil (clé hors synchro).
const COVER_VIEW_KEY = 'bt-cover-view';
const coverShown = () => ui.decor || localStorage.getItem(COVER_VIEW_KEY) !== 'off';

function playerTokens(positions) {
  return PLAYERS.filter(p => positions[p]).map(p => {
    const sheet = loadSheet(p);
    const fighter = fromSheet(p, sheet, PLAYER_COLORS[p]);
    return { id: p, player: p, label: fighter.name, color: PLAYER_COLORS[p], portrait: sheet.portrait, move: fighter.move, fighter, ...positions[p] };
  });
}

function allTokens(map, positions, profile) {
  const npcs = visibleTokens(map, profile).map(t => {
    if (t.kind !== 'npc') return { ...t };
    const preset = presetById(t.profile.preset);
    return { ...t, portrait: t.portrait || portraitUrl(preset.image), move: preset.move, fighter: fromProfile(t) };
  });
  return [...npcs, ...playerTokens(positions)];
}

const canMove = (profile, token) => profile === 'mj' || token.player === profile;

function tokenSvg(map, t, selected, turn, stance, conds = []) {
  const cell = cellSize(map);
  const { x, y } = cellCenter(map, t);
  const r = cell * 0.42;
  const clip = `bt-clip-${t.id}`;
  const face = t.portrait
    ? `<clipPath id="${clip}"><circle cx="0" cy="0" r="${r * 0.86}"/></clipPath><image href="${t.portrait}" x="${-r}" y="${-r}" width="${r * 2}" height="${r * 2}" clip-path="url(#${clip})" preserveAspectRatio="xMidYMid slice"/>`
    : `<text y="${r * 0.34}" font-size="${r * 0.9}">${esc(t.kind === 'marker' ? t.label.slice(0, 2) || '◆' : initials(t.label))}</text>`;
  const shape =
    t.kind === 'marker'
      ? `<rect x="${-r * 0.8}" y="${-r * 0.8}" width="${r * 1.6}" height="${r * 1.6}" rx="${r * 0.2}" transform="rotate(45)" fill="#0b0b0bd0" stroke="${t.color}" stroke-width="${r * 0.14}"/>`
      : `<circle r="${r}" fill="#0b0b0be0" stroke="${t.color}" stroke-width="${r * 0.16}"/>`;
  return `<g class="bt-token ${selected ? 'sel' : ''} ${t.hidden ? 'hid' : ''}" data-token="${esc(t.id)}" transform="translate(${x} ${y})" style="color:${t.color}"><g class="bt-tk" style="${t.fighter ? shakeStyle(t.id) : ''}">
    ${turn ? `<circle class="bt-turn" r="${r * 1.38}" fill="none" stroke-width="${r * 0.12}"/>` : ''}
    ${selected ? `<circle r="${r * 1.22}" fill="none" stroke="#fff" stroke-width="${r * 0.08}" stroke-dasharray="${r * 0.3} ${r * 0.2}"/>` : ''}
    ${shape}${face}
    ${t.fighter ? hpBar(t.fighter, r) : ''}
    ${stance ? `<g class="bt-stance ${stance.kind}" transform="translate(${r * 0.82} ${-r * 0.82})"><circle r="${r * 0.44}"/><text y="${r * 0.17}" font-size="${r * 0.48}">${stance.kind === 'cover' ? '🛡' : '🎯'}</text></g>` : ''}
    ${conds.length ? `<g class="bt-conds" transform="translate(${-r * 0.86} ${-r * 0.86})">${conds.map((k, i) => `<g transform="translate(0 ${i * r * 0.96})"><circle r="${r * 0.46}"/><text y="${r * 0.18}" font-size="${r * 0.52}">${CONDITIONS[k].icon}</text></g>`).join('')}</g>` : ''}
    ${t.label ? `<text class="bt-name" y="${r * 1.75}" font-size="${r * 0.5}">${esc(t.label)}</text>` : ''}
  </g></g>`;
}

function hpBar(f, r) {
  const pct = Math.max(0, Math.min(1, f.hp / f.maxHp));
  const color = f.wound.level === 'ok' ? '#c8ff3d' : f.wound.level === 'light' ? '#ffd23d' : '#ff4d6d';
  return `<rect x="${-r}" y="${r * 1.08}" width="${r * 2}" height="${r * 0.2}" rx="${r * 0.1}" fill="#000c"/><rect x="${-r}" y="${r * 1.08}" width="${r * 2 * pct}" height="${r * 0.2}" rx="${r * 0.1}" fill="${color}"/>`;
}

/** Fumée (combat) : −4 si le tireur, la cible ou la ligne de tir est dans la fumée. */
function smokePenalty(from, to) {
  const st = loadInit();
  if (!st.active || !st.smoke?.length) return 0;
  return [from, to, ...lineCells(from, to)].some(c => inSmoke(st, c)) ? 4 : 0;
}
// États posés par une grenade quand le jet de résistance est raté (p. 344-346).
const GRENADE_CONDITIONS = { flashbang: ['blind', 'deaf'], teargas: ['blind'], sleep: ['asleep'] };

/** Aveuglé (œil endommagé) : −2 aux attaques à distance. */
const blindPenalty = (from, ranged) => (ranged && hasCondition(loadInit(), from.id, 'blind') ? 2 : 0);
function withPenalties(p, smoke, blind) {
  return smoke || blind ? { ...p, base: p.base - smoke - blind, ...(smoke ? { smoke } : {}), ...(blind ? { blind } : {}) } : p;
}
function previewFor(from, a, target) {
  const p = attackPreview(from.fighter, a.weapon, target.fighter, distance(from, target).cells, a.mode);
  if (!p.ok) return p;
  return withPenalties(p, smokePenalty(from, target), blindPenalty(from, !!p.kind?.ranged));
}
function blastFor(from, a) {
  const p = blastPreview(from.fighter, a.weapon, distance(from, a.cell).cells);
  if (!p.ok) return p;
  return withPenalties(p, smokePenalty(from, a.cell), blindPenalty(from, true));
}

/** Étiquettes de visée : DD (ou esquive) au-dessus de chaque cible possible. */
function aimSvg(map, tokens) {
  const a = ui.attack;
  const from = a && tokens.find(t => t.id === a.from);
  if (!from) return '';
  const cell = cellSize(map);
  if (from.fighter.weapons[a.weapon]?.explosive) {
    if (!a.cell) return '';
    return tokens
      .filter(t => t.fighter && inBlast(a.cell, t))
      .map(t => {
        const { x, y } = cellCenter(map, t);
        return `<g class="bt-aim on" transform="translate(${x} ${y - cell * 0.78})"><text font-size="${cell * 0.36}">💥</text></g>`;
      })
      .join('');
  }
  return tokens
    .filter(t => t.fighter && t.id !== from.id)
    .map(t => {
      const p = previewFor(from, a, t);
      const { x, y } = cellCenter(map, t);
      const shield = p.ok && !p.opposed && blockingCover(map.cover, from, t) ? '🛡 ' : '';
      const text = !p.ok ? '✕' : p.opposed ? `esq. ${p.defense}` : `${shield}DD ${p.dv}`;
      return `<g class="bt-aim ${p.ok ? '' : 'no'} ${a.target === t.id ? 'on' : ''}" transform="translate(${x} ${y - cell * 0.78})"><text font-size="${cell * 0.36}">${text}</text></g>`;
    })
    .join('');
}

/** Anneau carré de cases entre min et max (distance RED : diagonale = 1 case). */
function ringPath(map, token, min, max) {
  const g = grid(map);
  const sq = n => {
    const x = map.offX + (token.col - n) * g.cell;
    const y = map.offY + (token.row - n) * g.cell;
    const w = (2 * n + 1) * g.cell;
    return `M${x} ${y}h${w}v${w}h${-w}Z`;
  };
  return sq(max) + (min > 0 ? sq(min - 1) : '');
}

function ringLabel(map, token, ring, text, color) {
  const g = grid(map);
  const col = token.col + Math.round((ring.min + ring.max) / 2);
  const inside = col < g.cols;
  const c = cellCenter(map, { col: inside ? col : token.col, row: inside ? token.row : token.row - Math.round((ring.min + ring.max) / 2) });
  if (c.y < map.offY) return '';
  return `<text class="bt-zone-label" x="${c.x}" y="${c.y + g.cell * 0.14}" font-size="${g.cell * 0.36}" style="fill:${color}">${text}</text>`;
}

/**
 * Zones du personnage sélectionné : marche (MOVE) / course (2 × MOVE),
 * ou, arme en main, la portée en dégradé selon le DD de chaque tranche.
 */
function zonesSvg(map, token, attack) {
  if (!token) return '';
  const rings = [];
  if (attack) {
    const weapon = token.fighter?.weapons[attack.weapon];
    if (!weapon) return '';
    for (const r of rangeRings(weapon, attack.mode)) {
      const color = r.melee ? '#ff9f3d' : dvColor(r.dv);
      rings.push({ ...r, color, text: r.melee ? 'Mêlée' : `DD ${r.dv}` });
    }
  } else if (token.move) {
    const z = token.zone || moveZones(token.move);
    if (z.walk > 0) rings.push({ min: 1, max: z.walk, color: '#3ddc84', text: 'Marche' });
    if (z.run > z.walk) rings.push({ min: z.walk + 1, max: z.run, color: '#ffd23d', text: 'Course' });
  }
  if (!rings.length) return '';
  return `<g class="bt-zones" clip-path="url(#bt-gridclip)">${rings.map(r => `<path d="${ringPath(map, token, r.min, r.max)}" fill-rule="evenodd" style="fill:${r.color};stroke:${r.color}"/>`).join('')}</g>
    <g class="bt-zone-labels">${rings.map(r => ringLabel(map, token, r, r.text, r.color)).join('')}</g>`;
}

/** Décors : un bloc par case, couleur du matériau ; trait plein = épais, pointillé = fin. */
function coverSvg(map) {
  const cell = cellSize(map);
  return (map.cover || [])
    .map(c => {
      const type = coverType(c.type);
      const x = map.offX + c.col * cell;
      const y = map.offY + c.row * cell;
      const pct = c.hp / type.hp;
      const pad = cell * 0.06;
      return `<g class="bt-cover ${c.hp > 0 ? '' : 'down'} ${type.thick ? 'thick' : 'thin'} ${ui.cover === c.id ? 'sel' : ''}" data-cover="${esc(c.id)}" transform="translate(${x} ${y})" style="color:${type.color}">
        <rect x="${pad}" y="${pad}" width="${cell - pad * 2}" height="${cell - pad * 2}" rx="${cell * 0.08}" stroke-width="${cell * (type.thick ? 0.07 : 0.045)}"/>
        ${c.hp > 0 ? `<rect class="bt-cover-hp" x="${cell * 0.14}" y="${cell * 0.76}" width="${cell * 0.72 * pct}" height="${cell * 0.08}"/>` : ''}
        <text x="${cell / 2}" y="${cell * 0.58}" font-size="${cell * 0.34}">${c.hp > 0 ? c.hp : '✕'}</text>
      </g>`;
    })
    .join('');
}

function rulerSvg(map, from, to) {
  const a = cellCenter(map, from);
  const b = cellCenter(map, to);
  const cell = cellSize(map);
  return `<g class="bt-ruler"><line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke-width="${cell * 0.08}"/>
    <circle cx="${a.x}" cy="${a.y}" r="${cell * 0.12}"/><circle cx="${b.x}" cy="${b.y}" r="${cell * 0.12}"/>
    <text x="${b.x}" y="${b.y - cell * 0.6}" font-size="${cell * 0.42}">${distanceLabel(from, to)}</text></g>`;
}

/** En combat, les zones du personnage actif montrent ce qu'il lui reste : marche = reste, course = reste + MOVE si l'action est libre. */
function combatZone(init, token) {
  if (!token || !init.active || init.turn?.id !== token.id) return null;
  return { walk: init.turn.moveLeft, run: init.turn.moveLeft + (init.turn.action ? token.move : 0) };
}

/** Zone 5 × 5 de l'explosion visée et nuages de fumée du combat. */
function blastSvg(map, init) {
  const cell = cellSize(map);
  const sq = (c, cls, extra = '') => `<rect class="${cls}" x="${map.offX + c.col * cell}" y="${map.offY + c.row * cell}" width="${cell}" height="${cell}" ${extra}/>`;
  const smoke = init.active ? (init.smoke || []).map(z => blastCells(z).map(c => sq(c, 'bt-smoke')).join('')).join('') : '';
  const a = ui.attack;
  const land = a?.result?.blast?.center;
  const area = a?.cell ? blastCells(a.cell).map(c => sq(c, 'bt-blast')).join('') + sq(a.cell, 'bt-blast-center') : '';
  const landed = land && (land.col !== a.cell?.col || land.row !== a.cell?.row) ? blastCells(land).map(c => sq(c, 'bt-blast landed')).join('') : '';
  return `<g class="bt-blasts" clip-path="url(#bt-gridclip)">${smoke}${area}${landed}</g>`;
}

function boardSvg(map, tokens, selectedId, turnId, init) {
  const g = grid(map);
  const sel = tokens.find(t => t.id === (ui.attack?.from || selectedId));
  const zone = combatZone(init, sel);
  const selected = sel && zone ? { ...sel, zone } : sel;
  return `<svg class="bt-svg" data-bt-svg>
    <defs><pattern id="bt-grid" x="${map.offX}" y="${map.offY}" width="${g.cell}" height="${g.cell}" patternUnits="userSpaceOnUse">
      <path d="M ${g.cell} 0 L 0 0 0 ${g.cell}" fill="none" stroke="#ffffff" stroke-opacity="0.32" stroke-width="${Math.max(1, g.cell * 0.025)}"/>
    </pattern><clipPath id="bt-gridclip"><rect x="${map.offX}" y="${map.offY}" width="${g.cols * g.cell}" height="${g.rows * g.cell}"/></clipPath></defs>
    <g data-bt-world>
      ${map.image ? `<image href="${map.image}" width="${map.w}" height="${map.h}"/>` : `<rect width="${map.w}" height="${map.h}" fill="#141a1c"/>`}
      <rect x="${map.offX}" y="${map.offY}" width="${g.cols * g.cell}" height="${g.rows * g.cell}" fill="url(#bt-grid)" pointer-events="none"/>
      <rect x="${map.offX}" y="${map.offY}" width="${g.cols * g.cell}" height="${g.rows * g.cell}" fill="none" stroke="#ffffff" stroke-opacity="0.5" stroke-width="${Math.max(1, g.cell * 0.03)}" pointer-events="none"/>
      <g data-bt-cover>${coverShown() ? coverSvg(map) : ''}</g>
      <g data-bt-under>${selected && !(selected.fighter && hasCondition(init, selected.id, 'asleep')) ? zonesSvg(map, selected, ui.attack) : ''}${blastSvg(map, init)}</g>
      <g data-bt-tokens>${tokens.map(t => tokenSvg(map, t, t.id === selectedId, t.id === turnId, init.active ? init.stances[t.id] : null, t.fighter ? conditionsOf(init, t.id) : [])).join('')}</g>
      <g data-bt-aim>${aimSvg(map, tokens)}</g>
      <g data-bt-fx>${fxSvg(cellSize(map))}</g>
      <g data-bt-over></g>
    </g>
  </svg>`;
}

function toolbar(profile, map, positions) {
  const mj = profile === 'mj';
  const shown = coverShown();
  const measure = `<button type="button" class="${ui.tool === 'measure' ? 'is-on' : ''}" data-bt-tool="measure" title="Mesurer une distance">📏 Mesurer</button>
    <button type="button" class="${shown ? 'is-on' : ''}" data-bt-cover-view aria-pressed="${shown}" title="Afficher ou masquer les décors">${shown ? '👁' : '🙈'} Décors</button>`;
  if (!mj) {
    return `<div class="bt-bar">
      <button type="button" class="${ui.placing ? 'is-on' : ''}" data-bt-place>${positions[profile] ? '📍 Déplacer mon jeton' : '📍 Placer mon jeton'}</button>
      ${measure}
    </div>`;
  }
  return `<div class="bt-bar">
    <label class="bt-file">🗺 Carte<input type="file" accept="image/*" data-bt-upload hidden></label>
    <button type="button" data-bt-add="npc">+ PNJ</button>
    <button type="button" class="${ui.encounter ? 'is-on' : ''}" data-bt-encounter title="Déployer une rencontre du bestiaire">⚔ Rencontre</button>
    <button type="button" data-bt-add="marker">+ Repère</button>
    <button type="button" class="${ui.decor ? 'is-on' : ''}" data-bt-decor title="Poser et modifier les décors">🧱 Poser</button>
    ${measure}
    <button type="button" class="${ui.settings ? 'is-on' : ''}" data-bt-settings>▦ Grille</button>
    <button type="button" class="${ui.presets ? 'is-on' : ''}" data-bt-presets title="Cartes préparées à l'avance">📁 Presets</button>
  </div>
  ${
    ui.settings
      ? `<div class="bt-grid-set">
      <label>Cases en largeur <span class="bt-step"><button type="button" data-bt-cols="-1">−</button><b>${map.cols}</b><button type="button" data-bt-cols="1">+</button></span></label>
      <label>Décalage ↔ <input type="range" min="0" max="${Math.floor(cellSize(map))}" value="${map.offX}" data-bt-off="offX"></label>
      <label>Décalage ↕ <input type="range" min="0" max="${Math.floor(cellSize(map))}" value="${map.offY}" data-bt-off="offY"></label>
      <button type="button" class="bt-danger" data-bt-clear>Retirer la carte et les jetons</button>
    </div>`
      : ''
  }${ui.presets ? presetsPanel(map) : ''}${ui.encounter ? encounterPanel() : ''}${ui.decor ? palette() : ''}`;
}

/** Dossier des cartes préparées : enregistrer la table actuelle, recharger ou supprimer un preset. */
function presetsPanel(map) {
  const list = normalizePresetIndex(read(PRESETS_KEY));
  const date = at => new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const rows = list
    .map(p => `<li><div><b>${esc(p.name)}</b><small>${p.image ? '🗺' : '▦'} ${p.tokens} jeton${p.tokens > 1 ? 's' : ''} · ${p.cover} décor${p.cover > 1 ? 's' : ''} · ${date(p.at)}</small></div>
      <button type="button" class="bt-apply" data-bt-preset-load="${esc(p.id)}">Charger</button><button type="button" class="bt-danger" data-bt-preset-del="${esc(p.id)}" title="Supprimer">✕</button></li>`)
    .join('');
  const empty = !map.image && !map.tokens.length && !map.cover.length;
  return `<div class="bt-grid-set bt-presets">
    <form data-bt-preset-form><input type="text" maxlength="40" placeholder="Nom de la carte" value="${esc(ui.presetName)}" data-bt-preset-name aria-label="Nom du preset">
    <button type="submit" class="bt-apply" ${empty || list.length >= MAX_PRESETS ? 'disabled' : ''}>💾 Enregistrer la table</button></form>
    ${rows ? `<ul>${rows}</ul>` : '<small>Aucune carte préparée. Montez une table (carte, PNJ, décors) puis enregistrez-la ici.</small>'}
  </div>`;
}

/** Rencontres du bestiaire : choix, nombre de joueurs, déploiement au centre de la vue. */
function encounterPanel() {
  const e = encounterById(ui.encId) || ENCOUNTERS[0];
  const groups = [...new Set(ENCOUNTERS.map(x => x.when))];
  const opts = groups.map(g => `<optgroup label="${esc(g)}">${ENCOUNTERS.filter(x => x.when === g).map(x => `<option value="${x.id}" ${x.id === e.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('');
  const roster = encounterRoster(e, ui.encPlayers);
  const names = e.members.map(m => `${countFor(m.n, ui.encPlayers)} × ${esc(presetById(m.id).name)}`).join(' · ');
  return `<div class="bt-grid-set bt-enc">
    <select data-bt-enc aria-label="Rencontre">${opts}</select>
    <small>${esc(e.text)}<br>${names}</small>
    <label>Joueurs <span class="bt-step"><button type="button" data-bt-enc-players="-1">−</button><b>${ui.encPlayers}</b><button type="button" data-bt-enc-players="1">+</button></span></label>
    <label class="bt-enc-hide"><input type="checkbox" data-bt-enc-hidden ${ui.encHidden ? 'checked' : ''}> Cachés aux joueurs</label>
    <button type="button" class="bt-apply" data-bt-enc-go>Déployer ${roster.length} PNJ</button>
  </div>`;
}

/** Palette des couvertures du livre : glisser sur la carte, ou toucher puis peindre. */
function palette() {
  const chip = t => `<button type="button" class="bt-chip ${ui.brush === t.id ? 'is-on' : ''}" data-bt-brush="${t.id}" style="--c:${t.color}" title="${esc(t.examples)}"><i class="${t.thick ? 'thick' : 'thin'}"></i><b>${esc(t.name)}</b><small>${t.hp} PV</small></button>`;
  return `<div class="bt-palette"><button type="button" class="bt-chip erase" data-bt-cover-clear><i></i><b>Tout effacer</b></button>${COVER_TYPES.map(chip).join('')}<button type="button" class="bt-chip erase ${ui.brush === 'erase' ? 'is-on' : ''}" data-bt-brush="erase"><i></i><b>Gomme</b></button></div>`;
}

/**
 * En combat : on attaque pendant son tour, avec son action ; une arme de CdT 2 permet deux attaques simples
 * (même arme ou une autre de CdT 2). Hors combat : simulation libre.
 */
function fireLocked(from, weapon, mode) {
  const st = loadInit();
  if (!st.active || !st.order.some(e => e.id === from.id)) return '';
  if (turnOf(st) !== from.id) return 'Pas son tour';
  if (canAttack(st, quickAttack(weapon, mode))) return '';
  return st.turn?.attacks ? '2ᵉ attaque : arme de CdT 2, tir simple' : 'Action utilisée';
}
/** Libellé du bouton d'attaque : « 2ᵉ attaque » quand il reste le second tir d'une CdT 2. */
function fireLabel(from, fallback) {
  const st = loadInit();
  return st.active && turnOf(st) === from.id && !st.turn?.action && st.turn?.attacks ? '2ᵉ attaque' : fallback;
}

function attackCard(tokens) {
  const a = ui.attack;
  const from = tokens.find(t => t.id === a.from);
  const target = tokens.find(t => t.id === a.target);
  const weapon = from.fighter.weapons[a.weapon];
  const kind = weaponKind(weapon.kind);
  if (weapon.explosive) return blastCard(tokens, from, weapon);
  const btn = (mode, label) => `<button type="button" data-bt-mode="${mode}" class="${a.mode === mode ? 'is-on' : ''}">${label}</button>`;
  const modes = `<div class="bt-modes">${btn('single', kind?.ranged ? 'Tir simple' : 'Normal')}${kind?.autofire && weapon.autofire !== undefined ? btn('autofire', 'Tir automatique') : ''}${AIMS.map(x => btn(`aim-${x.id}`, `🎯 ${x.label}`)).join('')}</div>${a.mode.startsWith('aim-') ? `<small>Tir visé : −8${from.fighter.scope ? ' (+1 lunette)' : ''}, ${esc(AIMS.find(x => `aim-${x.id}` === a.mode).note)}.</small>` : ''}`;
  if (!target) return `<div class="bt-attack"><strong>${esc(weapon.name)}</strong> <span>${esc(weapon.damage)} · base ${a.mode === 'autofire' ? weapon.autofire : weapon.base}</span>${modes}<small>Touchez une cible sur la carte. Les DD s'affichent au-dessus de chaque cible.</small><button type="button" class="bt-link" data-bt-cancel>Annuler</button></div>`;
  const p = previewFor(from, a, target);
  const head = `<div class="bt-vs"><b style="color:${from.color}">${esc(from.label)}</b> → <b style="color:${target.color}">${esc(target.label)}</b></div>`;
  const where = `${p.cells} case${p.cells > 1 ? 's' : ''} · ${p.meters} m${p.band ? ` (tranche ${p.band} m)` : ''}`;
  if (!p.ok) return `<div class="bt-attack">${head}<span>${esc(weapon.name)} · ${where}</span><p class="bt-warn">${esc(p.reason)}</p>${modes}<button type="button" class="bt-link" data-bt-cancel>Annuler</button></div>`;
  const target2 = p.opposed ? `esquive ${p.defense} + d10` : `DD ${p.dv}`;
  const block = !p.opposed && blockingCover(loadMap().cover, from, target);
  const btype = block && coverType(block.type);
  const shield = block ? `<p class="bt-cover-note">🛡 ${esc(target.label)} est à couvert derrière <b>${esc(btype.name)}</b> (${block.hp}/${btype.hp} PV) : le tir touche le décor, l'excédent est perdu.</p>` : '';
  const r = a.result;
  const res = !r
    ? ''
    : r.cover
      ? `${dieHtml(r.res.roll.first, r.at || 0)}<div class="bt-result ${r.res.hit ? 'ok' : 'ko'} ${reveal(r.at || 0).cls}" style="${reveal(r.at || 0).style}"><strong>${r.res.hit ? (r.cover.immune ? 'Sans effet' : r.cover.destroyed ? 'Décor détruit' : `Décor · −${r.cover.damage} PV`) : 'Raté'}</strong><span>${esc(r.sum.text)}</span>
        ${r.res.hit && !r.cover.immune && !r.applied ? '<button type="button" class="bt-apply" data-bt-apply>Appliquer au décor</button>' : r.applied ? '<small>Dégâts appliqués au décor.</small>' : ''}</div>`
      : `${dieHtml(r.res.roll.first, r.at || 0)}<div class="bt-result ${r.res.hit ? 'ok' : 'ko'} ${reveal(r.at || 0).cls}" style="${reveal(r.at || 0).style}"><strong>${r.res.hit ? 'Touché' : 'Raté'}${r.res.hit ? ` · ${r.res.hpLoss} PV` : ''}</strong><span>${esc(r.sum.text)}</span>
      ${r.res.hit && r.res.hpLoss && !r.applied ? '<button type="button" class="bt-apply" data-bt-apply>Appliquer les dégâts</button>' : r.applied ? '<small>Dégâts appliqués.</small>' : ''}</div>`;
  return `<div class="bt-attack">${head}
    <span>${esc(weapon.name)} · ${esc(p.mode === 'autofire' ? '2d6 × marge' : weapon.damage)} · ${where}</span>${modes}
    ${shield}${p.smoke ? '<p class="bt-cover-note">🌫 Fumée : −4.</p>' : ''}${p.blind ? '<p class="bt-cover-note">🙈 Aveuglé : −2.</p>' : ''}<div class="bt-odds"><span>Attaque <b>${p.base} + d10</b></span><span>contre <b>${target2}</b></span>${p.dodge ? '<small>Cible REF 8+ : elle peut esquiver à la place.</small>' : ''}</div>
    ${res}
    <div class="bt-actions">${fireLocked(from, weapon, a.mode) ? `<span class="bt-locked">${esc(fireLocked(from, weapon, a.mode))}</span>` : `<button type="button" class="bt-fire" data-bt-fire>🎲 ${fireLabel(from, r ? 'Relancer' : 'Attaquer')}</button>`}<button type="button" class="bt-link" data-bt-cancel>Fin de l'attaque</button></div>
  </div>`;
}

function fighterCard(profile, t) {
  const f = t.fighter;
  const mine = canMove(profile, t);
  const secret = !f.player && profile !== 'mj';
  const face = t.portrait ? `<img src="${t.portrait}" alt="">` : `<span>${esc(initials(t.label))}</span>`;
  const pct = Math.max(0, Math.min(100, (f.hp / f.maxHp) * 100));
  const stats = secret
    ? `<div class="bt-stats"><span><small>État</small>${esc(f.wound.label)}</span></div>`
    : `<div class="bt-stats">
        <span class="hp ${f.wound.level}"><small>PV</small>${f.hp}/${f.maxHp}<i><em style="width:${pct}%"></em></i></span>
        <span><small>PA tête / corps</small>${f.spHead} / ${f.spBody}</span>
        <span><small>Marche / course</small>${f.move * 2} / ${f.move * 4} m</span>
        <span><small>Esquive</small>${f.evasion}</span>
      </div>`;
  const hpCtl = profile === 'mj' && !f.player
    ? `<div class="bt-hpctl"><button type="button" data-bt-hp="-5">−5</button><button type="button" data-bt-hp="-1">−1</button><button type="button" data-bt-hp="1">+1</button><button type="button" data-bt-hp="reset">PV max</button></div>`
    : '';
  const init = loadInit();
  const conds = conditionsOf(init, t.id);
  const asleep = conds.includes('asleep');
  const states = conds.length
    ? `<div class="bt-conds-list">${conds.map(k => `<span class="bt-cond" title="${esc(CONDITIONS[k].note)}">${CONDITIONS[k].icon} ${CONDITIONS[k].label}<small>${esc(CONDITIONS[k].note)}${init.conditions[t.id][k] && init.active ? ` · jusqu’au round ${init.conditions[t.id][k]}` : ''}</small></span>`).join('')}</div>`
    : '';
  const condCtl = profile === 'mj'
    ? `<div class="bt-hpctl bt-condctl">${Object.entries(CONDITIONS).map(([k, c]) => `<button type="button" data-bt-cond="${k}" class="${conds.includes(k) ? 'is-on' : ''}" title="${esc(c.note)}">${c.icon} ${c.label}</button>`).join('')}</div>`
    : '';
  const weapons = mine && asleep
    ? '<p class="bt-warn">💤 Inconscient : ne peut ni agir ni se déplacer.</p>'
    : mine
    ? `<div class="bt-weapons">${f.weapons.map((wp, i) => `<button type="button" data-bt-weapon="${i}" class="${ui.attack?.from === t.id && ui.attack.weapon === i ? 'is-on' : ''}"><b>${wp.explosive ? '🧨 ' : wp.cyber ? '⚙ ' : ''}${esc(wp.name)}</b><small>${wp.qty !== undefined ? `×${wp.qty} · ` : ''}${esc(wp.damage)} · base ${wp.base}${wp.rof > 1 ? ' · CdT 2' : ''}</small></button>`).join('')}</div>`
    : '';
  const cyber = !secret && f.cyber?.length ? `<small class="bt-cyber">⚙ ${f.cyber.map(esc).join(' · ')}</small>` : '';
  return `<div class="bt-card">
    <div class="bt-card-head"><div class="bt-face" style="border-color:${t.color}">${face}</div>
      <div><strong>${esc(t.label)}</strong><small>${esc(secret ? '' : f.role || '')}${secret ? '' : ' · '}${esc(f.wound.label)}</small></div></div>
    ${stats}${cyber}${states}${hpCtl}${condCtl}${weapons}
  </div>`;
}

function npcEditor(t) {
  let library = [];
  try {
    library = loadNPCs();
  } catch {
    library = [];
  }
  const libName = n => n.nickname || [n.firstName, n.lastName].filter(Boolean).join(' ') || 'PNJ';
  return `<div class="bt-edit">
    <input data-bt-label value="${esc(t.label)}" maxlength="24" placeholder="${t.kind === 'marker' ? 'Repère' : 'Nom du PNJ'}" aria-label="Nom du jeton">
    ${t.kind === 'npc' ? `<select data-bt-preset aria-label="Profil de combat">${CATEGORIES.map(c => `<optgroup label="${esc(c.label)}">${NPC_PRESETS.filter(p => p.cat === c.id).map(p => `<option value="${p.id}" ${p.id === t.profile.preset ? 'selected' : ''}>${esc(p.name)} (${p.tier})</option>`).join('')}</optgroup>`).join('')}</select>` : ''}
    ${t.kind === 'npc' && library.length ? `<select data-bt-library aria-label="PNJ de la bibliothèque"><option value="">Bibliothèque PNJ…</option>${library.map(n => `<option value="${esc(n.id)}">${esc(libName(n))}</option>`).join('')}</select>` : ''}
    <div class="bt-colors">${TOKEN_COLORS.map(c => `<button type="button" data-bt-color="${c}" style="background:${c}" class="${c === t.color ? 'is-on' : ''}" aria-label="Couleur"></button>`).join('')}</div>
    <button type="button" data-bt-hide class="${t.hidden ? 'is-on' : ''}">${t.hidden ? '🙈 Caché' : '👁 Visible'}</button>
    <button type="button" class="bt-danger" data-bt-delete>Supprimer</button>
  </div>`;
}

function coverCard(profile, c) {
  const type = coverType(c.type);
  const pct = Math.max(0, Math.min(100, (c.hp / type.hp) * 100));
  const mj = profile === 'mj';
  return `<div class="bt-card">
    <div class="bt-card-head"><div class="bt-face bt-face-cover" style="border-color:${type.color};color:${type.color}">🧱</div>
      <div><strong>${esc(type.name)}</strong><small>${c.hp > 0 ? 'Couverture' : 'Détruit : ne protège plus'}${type.examples ? ` · ${esc(type.examples)}` : ''}</small></div></div>
    <div class="bt-stats"><span class="hp ${c.hp > 0 ? 'ok' : 'mortal'}"><small>PV</small>${c.hp}/${type.hp}<i><em style="width:${pct}%"></em></i></span><span><small>Case</small>2 × 2 m</span></div>
    ${mj ? `<select data-bt-cover-type aria-label="Matériau">${COVER_TYPES.map(t => `<option value="${t.id}" ${t.id === c.type ? 'selected' : ''}>${esc(t.name)} (${t.hp} PV)</option>`).join('')}</select>
    <div class="bt-hpctl"><button type="button" data-bt-cover-hp="-5">−5</button><button type="button" data-bt-cover-hp="-1">−1</button><button type="button" data-bt-cover-hp="1">+1</button><button type="button" data-bt-cover-hp="reset">Réparer</button><button type="button" class="bt-danger" data-bt-cover-delete>Supprimer</button></div>` : ''}
  </div>`;
}

/** Grenade ou lance-grenades : on vise une case, l'explosion touche 5 × 5 cases (10 × 10 m). */
function blastCard(tokens, from, weapon) {
  const a = ui.attack;
  const grenadeSel = weapon.kind === 'grenade' && !weapon.grenade
    ? `<select data-bt-grenade aria-label="Type de grenade">${GRENADES.map(g => `<option value="${g.id}" ${g.id === a.grenade ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>`
    : '';
  const g = grenadeById(weapon.grenade || (weapon.kind === 'grenade' ? a.grenade : 'explosive'));
  const info = `<small>${esc(g.note || g.effect)}${g.check ? ` · jet de ${g.check === 'resist' ? 'Résistance' : 'Cybertech'} DD ${g.dv}` : ''}</small>`;
  const top = `<strong>🧨 ${esc(weapon.name)}${weapon.qty !== undefined ? ` ×${weapon.qty}` : ''}</strong><span>${weapon.thrown ? 'DEX + Athlétisme' : 'Base'} ${weapon.base} · DD du lance-grenades${weapon.thrown ? ' · 25 m max' : ''}</span>${grenadeSel}${info}`;
  if (weapon.qty === 0 && !a.result) return `<div class="bt-attack">${top}<p class="bt-warn">Plus de grenade de ce type sur la fiche.</p><button type="button" class="bt-link" data-bt-cancel>Annuler</button></div>`;
  if (!a.cell) return `<div class="bt-attack">${top}<small>Touchez la case visée. L'explosion couvre 5 × 5 cases.</small><button type="button" class="bt-link" data-bt-cancel>Annuler</button></div>`;
  const p = blastFor(from, a);
  const hit = tokens.filter(t => t.fighter && inBlast(a.cell, t));
  const where = `${p.cells} case${p.cells > 1 ? 's' : ''} · ${p.meters} m${p.band ? ` (tranche ${p.band} m)` : ''}`;
  if (!p.ok) return `<div class="bt-attack">${top}<span>${where}</span><p class="bt-warn">${esc(p.reason)}</p><button type="button" class="bt-link" data-bt-cancel>Annuler</button></div>`;
  const r = a.result;
  const res = r ? blastResult(tokens, r) : '';
  return `<div class="bt-attack">${top}<span>${where}</span>
    ${p.smoke ? '<p class="bt-cover-note">🌫 Fumée : −4.</p>' : ''}${p.blind ? '<p class="bt-cover-note">🙈 Aveuglé : −2.</p>' : ''}
    <div class="bt-odds"><span>Lancer <b>${p.base} + d10</b></span><span>contre <b>DD ${p.dv}</b></span></div>
    <small>Dans la zone : ${hit.length ? hit.map(t => esc(t.label)).join(', ') : 'personne'}. REF 8+ peut esquiver hors de la zone.</small>
    ${res}
    <div class="bt-actions">${fireLocked(from, weapon, 'single') ? `<span class="bt-locked">${esc(fireLocked(from, weapon, 'single'))}</span>` : `<button type="button" class="bt-fire" data-bt-fire>🎲 ${r ? 'Relancer' : 'Lancer'}</button>`}<button type="button" class="bt-link" data-bt-cancel>Fin de l'attaque</button></div>
  </div>`;
}

function blastResult(tokens, r) {
  const name = id => esc(tokens.find(t => t.id === id)?.label || 'Personnage caché');
  const lines = r.blast.results
    .map(x => {
      if (x.dodged) return `<li>${name(x.id)} : esquive (${x.dodge})</li>`;
      if (x.covered) return `<li>${name(x.id)} : protégé par un décor</li>`;
      const parts = [];
      if (x.hpLoss !== undefined && x.sp !== undefined) parts.push(`${r.blast.damage} − PA ${x.sp} = ${x.through}${r.blast.critical && x.through ? ' + 5' : ''}`);
      if (x.check) parts.push(`${x.check.total} contre DD ${x.check.dv} : ${x.failed ? 'raté' : 'résiste'}`);
      if (x.effect) parts.push(x.effect);
      if (x.failed) for (const k of GRENADE_CONDITIONS[r.blast.grenade] || []) parts.push(`${CONDITIONS[k].icon} ${CONDITIONS[k].label.toLowerCase()}`);
      if (x.burning) parts.push('🔥 en feu');
      return `<li>${name(x.id)} : ${parts.join(' · ') || 'rien'}${x.hpLoss ? ` → <b>−${x.hpLoss} PV</b>` : ''}</li>`;
    })
    .join('');
  const covers = r.blast.coverHits.length ? `<li>Décors : ${r.blast.coverHits.map(h => `${h.before} → ${h.after} PV${h.after ? '' : ' (détruit)'}`).join(', ')}</li>` : '';
  const states = GRENADE_CONDITIONS[r.blast.grenade] || [];
  const anything = r.blast.results.some(x => x.hpLoss || x.burning || (x.failed && states.length)) || r.blast.coverHits.length || r.blast.smoke;
  const rv = reveal(r.at || 0);
  return `${dieHtml(r.die ?? '?', r.at || 0)}<div class="bt-result ${r.hit ? 'ok' : 'ko'} ${rv.cls}" style="${rv.style}"><strong>${r.hit ? 'Dans le mille' : 'Raté : l’explosif dévie'}${r.blast.damage ? ` · ${r.blast.damage} dégâts` : ''}</strong>
    <span>${esc(r.text)}</span><ul class="bt-holds">${lines || '<li>Personne dans la zone.</li>'}${covers}${r.blast.smoke ? '<li>🌫 Zone enfumée pendant 1 minute.</li>' : ''}</ul>
    ${anything && !r.applied ? '<button type="button" class="bt-apply" data-bt-apply>Appliquer</button>' : r.applied ? '<small>Appliqué.</small>' : ''}</div>`;
}

/** Déplacement qui traverse une ligne tenue : confirmation avant le tir. */
function crossCard(tokens) {
  const p = ui.pending;
  const mover = tokens.find(t => t.id === p.id);
  const list = p.triggers
    .map(tr => {
      const h = tokens.find(t => t.id === tr.holder);
      return h ? `<li><b style="color:${h.color}">${esc(h.label)}</b> · ${esc(h.fighter.weapons[tr.weapon]?.name || '')} · ${tr.cells * 2} m</li>` : '<li>Un ennemi caché</li>';
    })
    .join('');
  return `<div class="bt-attack"><p class="bt-warn">⚠ ${esc(mover?.label || 'Ce personnage')} traverse une ligne tenue :</p><ul class="bt-holds">${list}</ul>
    <small>Si tu continues, le tir se déclenche aussitôt.</small>
    <div class="bt-actions"><button type="button" class="bt-fire" data-bt-cross-go>Continuer</button><button type="button" class="bt-link" data-bt-cross-cancel>Annuler</button></div></div>`;
}

function reactionCard() {
  return `<div class="bt-attack">${ui.reaction.items
    .map((it, i) => `<div class="bt-result ${it.res.hit ? 'ok' : 'ko'}"><strong>🎯 ${esc(it.holder)} → ${esc(it.targetLabel)} : ${it.res.hit ? `Touché · ${it.res.hpLoss} PV` : 'Raté'}</strong><span>${esc(it.weapon)} · ${esc(it.sum.text)}</span>
      ${it.res.hit && it.res.hpLoss && !it.applied ? `<button type="button" class="bt-apply" data-bt-react-apply="${i}">Appliquer les dégâts</button>` : it.applied ? '<small>Dégâts appliqués.</small>' : ''}</div>`)
    .join('')}<button type="button" class="bt-link" data-bt-react-close>Fermer</button></div>`;
}

function bubble(profile, map, tokens) {
  let body = '';
  let title = '';
  if (ui.pending) {
    body = crossCard(tokens);
    title = 'Ligne tenue';
  } else if (ui.reaction) {
    body = reactionCard();
    title = 'Tir en réaction';
  } else if (ui.attack && tokens.some(t => t.id === ui.attack.from)) {
    body = attackCard(tokens);
    title = 'Attaque';
  } else {
    ui.attack = null;
    const t = tokens.find(x => x.id === ui.selected);
    const c = !t && ui.cover && (map.cover || []).find(x => x.id === ui.cover);
    if (c) {
      title = 'Décor';
      body = coverCard(profile, c);
    } else if (!t) return '';
    else {
    title = t.fighter ? 'Personnage' : 'Repère';
    body = (t.fighter ? fighterCard(profile, t) : `<div class="bt-card"><strong style="color:${t.color}">${esc(t.label || 'Repère')}</strong></div>`) + (profile === 'mj' && !t.player ? npcEditor(t) : '');
    }
  }
  const pos = ui.bubble || { x: 10, y: 10 };
  return `<div class="bt-bubble" data-bt-bubble style="left:${pos.x}px;top:${pos.y}px">
    <div class="bt-grip" data-bt-grip><span>⠿ ${title}</span><button type="button" data-bt-close aria-label="Fermer">×</button></div>
    <div class="bt-bubble-body">${body}</div>
  </div>`;
}

/** Ordre du tour : initiative REF + 1d10, personnage actif en surbrillance. */
/** Ordre du tour (mode combat) : initiative REF + 1d10, personnage actif en surbrillance. */
function timeline(profile, init, tokens) {
  const byId = Object.fromEntries(tokens.map(t => [t.id, t]));
  const cur = turnOf(init);
  const mj = profile === 'mj';
  const entries = init.active ? init.order.filter(e => byId[e.id]) : [];
  if (!init.active && !mj) return '';
  const chips = entries
    .map(e => {
      const t = byId[e.id];
      const face = t.portrait ? `<img src="${t.portrait}" alt="">` : esc(initials(t.label));
      const st = init.stances[e.id];
      return `<button type="button" class="bt-tl-chip ${e.id === cur ? 'on' : ''} ${t.fighter?.wound.level === 'mortal' ? 'down' : ''}" data-bt-turn="${esc(e.id)}" style="--c:${t.color}" title="${esc(t.label)}"><i>${face}</i><b>${e.init}</b>${st ? `<em>${st.kind === 'cover' ? '🛡' : '🎯'}</em>` : ''}</button>`;
    })
    .join('');
  const tools = mj
    ? init.active
      ? '<button type="button" class="bt-tl-btn" data-bt-combat-end>■ Fin du combat</button>'
      : '<button type="button" class="bt-tl-btn go" data-bt-combat title="Initiative pour tous les personnages posés, puis premier tour">⚔ Combat</button>'
    : '';
  return `<div class="bt-top" data-bt-tl><div class="bt-tl"><div class="bt-tl-list">${entries.length ? `<span class="bt-tl-round">R${init.round}</span>` : ''}${chips}</div>${tools ? `<div class="bt-tl-tools">${tools}</div>` : ''}</div>${hud(profile, init, byId)}</div>`;
}

/** Tour en cours : action et déplacement restants, courir, fin du tour avec posture. */
function hud(profile, init, byId) {
  if (!init.active || !init.turn) return '';
  const t = byId[init.turn.id];
  const mine = profile === 'mj' || init.turn.id === profile;
  const who = t ? `<span class="bt-hud-who" style="--c:${t.color}">Tour de <b>${esc(t.label)}</b></span>` : '<span class="bt-hud-who">Tour d’un PNJ</span>';
  const { action, moveLeft } = init.turn;
  const second = !action && init.turn.attacks > 0;
  const pips = `<span class="bt-pip ${action || second ? 'on' : 'off'}" ${second ? 'title="CdT 2 : une seconde attaque simple avec une arme de CdT 2"' : ''}>🎯 ${second ? '2ᵉ attaque (CdT 2)' : `Action ${action}/1`}</span><span class="bt-pip ${moveLeft ? 'on' : 'off'}">👣 ${moveLeft} case${moveLeft > 1 ? 's' : ''} · ${moveLeft * 2} m</span>`;
  if (!mine || !t) return `<div class="bt-hud">${who}${pips}</div>`;
  if (ui.ending) {
    const weapons = t.fighter.weapons.map((w, i) => `<option value="${i}">${esc(w.name)}</option>`).join('');
    return `<div class="bt-hud ending">${who}
      <span class="bt-hud-q">Fin du tour :</span>
      <button type="button" class="bt-hud-btn" data-bt-end="cover">🛡 À couvert</button>
      <span class="bt-hud-hold"><button type="button" class="bt-hud-btn" data-bt-end="hold" ${action ? '' : 'disabled title="Il faut garder son action pour tenir une ligne"'}>🎯 Tenir une ligne</button>${action && t.fighter.weapons.length > 1 ? `<select data-bt-hold-weapon aria-label="Arme">${weapons}</select>` : ''}</span>
      <button type="button" class="bt-hud-btn" data-bt-end="none">Rien</button>
      <button type="button" class="bt-link" data-bt-end-cancel>Annuler</button>
    </div>`;
  }
  const burning = init.burning?.[t.id];
  return `<div class="bt-hud">${who}${pips}${burning ? '<span class="bt-pip fire">🔥 En feu</span>' : ''}${init.turn.slowed ? '<span class="bt-pip off" title="Oreille endommagée : plus de 4 m à pied au tour précédent">🔇 Pas de mouvement</span>' : ''}${init.conditions?.[t.id]?.blind !== undefined ? '<span class="bt-pip off">🙈 −2 à distance</span>' : ''}
    ${action && t.fighter ? `<button type="button" class="bt-hud-btn" data-bt-run title="Utiliser l'action pour un second mouvement">🏃 Courir +${t.fighter.move}</button>` : ''}
    ${action && burning ? '<button type="button" class="bt-hud-btn" data-bt-extinguish title="Une action pour éteindre le feu">🧯 Éteindre</button>' : ''}
    ${action && t.fighter?.sandevistan && !init.boosted?.[t.id] ? '<button type="button" class="bt-hud-btn" data-bt-sandevistan title="Action : +3 à l’initiative pour une minute">⚡ Sandevistan</button>' : ''}
    <button type="button" class="bt-hud-btn go" data-bt-end-open>Fin du tour</button>
  </div>`;
}

function hint(profile, map, positions) {
  if (ui.placing) return 'Touchez une case pour y poser votre jeton.';
  if (ui.attack && !ui.attack.target && !ui.attack.cell) return 'Choisissez la cible de l’attaque (ou la case visée pour un explosif).';
  if (ui.decor) return ui.brush ? (ui.brush === 'erase' ? 'Gomme : touchez ou glissez sur les décors à retirer.' : `Peignez les cases avec « ${coverType(ui.brush).name} ». Glissez un décor pour le déplacer.`) : 'Glissez un matériau sur la carte, ou touchez-le pour peindre plusieurs cases.';
  if (ui.tool === 'measure') return 'Glissez sur la carte pour mesurer (1 case = 2 m, diagonale = 1 case).';
  if (!map.image && profile === 'mj') return 'Déposez une carte avec « 🗺 Carte », puis réglez la grille.';
  if (profile !== 'mj' && !positions[profile]) return 'Placez votre jeton pour rejoindre le plateau.';
  return '';
}

function tableHtml(profile) {
  const map = loadMap();
  const positions = loadPositions(map);
  const tokens = allTokens(map, positions, profile);
  if (ui.selected && !tokens.some(t => t.id === ui.selected)) ui.selected = '';
  const h = ui.flash || hint(profile, map, positions);
  ui.flash = '';
  const init = loadInit();
  const turnId = init.active ? turnOf(init) : '';
  return `${toolbar(profile, map, positions)}
  <div class="bt-stage" data-bt-stage>
    ${boardSvg(map, tokens, ui.selected, turnId, init)}
    ${timeline(profile, init, tokens)}
    <div class="bt-zoom"><button type="button" data-bt-zoom="1.25" aria-label="Zoomer">+</button><button type="button" data-bt-zoom="0.8" aria-label="Dézoomer">−</button><button type="button" data-bt-fit aria-label="Toute la carte">⤢</button></div>
    <div class="bt-info" data-bt-info ${h ? '' : 'hidden'}>${esc(h)}</div>
    ${bubble(profile, map, tokens)}
  </div>`;
}

export function battleView(profile) {
  return `<div class="bt" data-battle="${profile}">${tableHtml(profile)}</div>`;
}

/** Carte réduite à 2048 px max (JPEG) pour rester légère à synchroniser. */
async function shrinkMap(file, max = 2048) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { image: canvas.toDataURL('image/jpeg', 0.78), w: canvas.width, h: canvas.height };
}

export function bindBattle(scope = document) {
  const root = scope.querySelector('[data-battle]');
  if (!root) return () => {};
  const profile = root.dataset.battle;
  const pointers = new Map();
  let gesture = null;

  const els = () => ({ svg: root.querySelector('[data-bt-svg]'), world: root.querySelector('[data-bt-world]'), over: root.querySelector('[data-bt-over]'), under: root.querySelector('[data-bt-under]'), info: root.querySelector('[data-bt-info]') });
  const applyView = () => {
    const { world } = els();
    if (world && ui.view) world.setAttribute('transform', `translate(${ui.view.tx} ${ui.view.ty}) scale(${ui.view.s})`);
  };
  const fit = () => {
    const { svg } = els();
    const map = loadMap();
    const r = svg.getBoundingClientRect();
    const s = Math.min(r.width / map.w, r.height / map.h) || 1;
    ui.view = { s, tx: (r.width - map.w * s) / 2, ty: (r.height - map.h * s) / 2, key: map.image.slice(-32) + map.w };
    applyView();
  };
  // Tant que l'utilisateur n'a pas déplacé la bulle, elle se met dans le coin qui ne cache pas le personnage.
  const placeBubble = () => {
    const box = root.querySelector('[data-bt-bubble]');
    if (!box || ui.bubble) return;
    const id = ui.attack?.from || ui.selected;
    const tok = id && root.querySelector(`[data-token="${CSS.escape(id)}"]`);
    const stage = box.parentElement;
    const s = stage.getBoundingClientRect();
    const tl = root.querySelector('[data-bt-tl]');
    const top = tl ? tl.offsetTop + tl.offsetHeight + 8 : 10;
    const corners = [
      { x: 10, y: top },
      { x: s.width - box.offsetWidth - 10, y: top },
      { x: 10, y: s.height - box.offsetHeight - 10 },
      { x: s.width - box.offsetWidth - 10, y: s.height - box.offsetHeight - 10 },
    ].map(c => ({ x: Math.max(0, c.x), y: Math.max(top, c.y) }));
    let best = corners[0];
    if (tok) {
      const r = tok.getBoundingClientRect();
      const cx = r.left + r.width / 2 - s.left;
      const cy = r.top + r.height / 2 - s.top;
      const covers = c => cx > c.x - r.width && cx < c.x + box.offsetWidth + r.width && cy > c.y - r.height && cy < c.y + box.offsetHeight + r.height;
      best = corners.find(c => !covers(c));
      if (!best) {
        // Petit écran : bulle en bas, et la carte glisse pour garder le personnage visible au-dessus.
        best = corners[2];
        ui.view = { ...ui.view, ty: ui.view.ty + (top + (best.y - top) / 2 - cy) };
        applyView();
      }
    }
    box.style.left = `${best.x}px`;
    box.style.top = `${best.y}px`;
  };
  const render = () => {
    root.innerHTML = tableHtml(profile);
    const map = loadMap();
    if (!ui.view || ui.view.key !== map.image.slice(-32) + map.w) fit();
    else applyView();
    placeBubble();
    refreshFx(map);
  };

  /* ---------- Animations ---------- */
  const fxId = () => `${profile}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const cellPos = c => cellCenter(loadMap(), c);
  let fxTimer = 0;
  /** Redessine seulement le calque des effets, les secousses et les dés (sans rendu complet). */
  const refreshFx = (map = loadMap()) => {
    const layer = root.querySelector('[data-bt-fx]');
    if (layer) layer.innerHTML = fxSvg(cellSize(map));
    for (const tk of root.querySelectorAll('[data-token]')) {
      const inner = tk.querySelector('.bt-tk');
      if (inner) inner.style.cssText = shakeStyle(tk.dataset.token);
    }
    const svg = root.querySelector('[data-bt-svg]');
    if (svg) svg.style.animation = screenShake();
    spinDice(root);
  };
  /** Joue des effets ; vibre sur l'appareil du personnage touché (et léger retour pour le tireur). */
  const play = (list, e) => {
    if (e?.id) firstSeen(e.id);
    const end = addFx(list);
    refreshFx();
    const now = Date.now();
    for (const f of list) {
      if (f.type === 'impact' && f.dmg > 0 && f.target === profile) setTimeout(() => navigator.vibrate?.([90, 40, 140]), Math.max(0, f.t0 - now));
      if ((f.type === 'tracer' || f.type === 'slash' || f.type === 'arc') && e?.mine) setTimeout(() => navigator.vibrate?.(25), Math.max(0, f.t0 - now));
    }
    clearTimeout(fxTimer);
    fxTimer = setTimeout(function again() {
      refreshFx();
      if (Date.now() < end) fxTimer = setTimeout(again, 250);
    }, Math.max(50, end - Date.now() + 30));
  };
  /** Effets venus d'un autre appareil (journal synchronisé). */
  const playRemote = () => {
    const now = Date.now();
    for (const entry of readLog().slice(0, 5)) {
      const e = entry?.fx;
      if (!e || now - (entry.at || 0) > 8000 || !firstSeen(e.id)) continue;
      const map = loadMap();
      const pos = c => cellCenter(map, c);
      play(e.kind === 'blast' ? blastFx(pos, e, 0) : shotFx(pos, e, 0), e);
    }
  };
  const setInfo = text => {
    const { info } = els();
    if (!info) return;
    info.hidden = !text;
    info.textContent = text;
  };
  const toWorld = (cx, cy) => {
    const r = els().svg.getBoundingClientRect();
    return { x: (cx - r.left - ui.view.tx) / ui.view.s, y: (cy - r.top - ui.view.ty) / ui.view.s };
  };
  const zoomAt = (factor, cx, cy) => {
    const r = els().svg.getBoundingClientRect();
    const px = cx - r.left;
    const py = cy - r.top;
    const s = Math.min(8, Math.max(0.05, ui.view.s * factor));
    const k = s / ui.view.s;
    ui.view = { ...ui.view, s, tx: px - (px - ui.view.tx) * k, ty: py - (py - ui.view.ty) * k };
    applyView();
  };

  const tokenById = id => {
    const map = loadMap();
    return allTokens(map, loadPositions(map), profile).find(t => t.id === id);
  };
  const moveToken = (id, cell) => {
    const map = loadMap();
    const positions = loadPositions(map);
    if (occupied(map, positions, cell, id)) return false;
    if (PLAYERS.includes(id)) localStorage.setItem(posKey(id), JSON.stringify(cell));
    else {
      const t = map.tokens.find(x => x.id === id);
      if (!t) return false;
      Object.assign(t, cell);
      saveMap(map);
    }
    return true;
  };
  const updateToken = change => {
    const map = loadMap();
    const t = map.tokens.find(x => x.id === ui.selected);
    if (!t) return;
    change(t, map);
    saveMap(map);
    render();
  };

  /* ---------- Mode combat ---------- */
  const combatFighters = () => {
    const map = loadMap();
    return Object.fromEntries(allTokens(map, loadPositions(map), 'mj').filter(t => t.fighter).map(t => [t.id, { id: t.id, ref: t.fighter.ref, initBonus: t.fighter.initBonus || 0, move: t.fighter.move, hp: t.fighter.hp }]));
  };
  const canPlay = st => st.active && (profile === 'mj' || turnOf(st) === profile);
  /** Déplacement : en combat, seulement pendant son tour et dans la limite du mouvement restant. Renvoie un message, '' si fait. */
  const tryMove = (token, to, confirmed = false) => {
    const map = loadMap();
    const positions = loadPositions(map);
    if (occupied(map, positions, to, token.id)) return 'Case occupée.';
    let st = loadInit();
    if (token.fighter && !canAct(st, token.id)) return `${token.label || 'Ce personnage'} est inconscient.`;
    const inCombat = st.active && !!token.fighter && st.order.some(e => e.id === token.id);
    const current = inCombat && turnOf(st) === token.id;
    const cells = distance(token, to).cells;
    if (inCombat && !current && profile !== 'mj') return 'Ce n’est pas son tour.';
    if (current) {
      if (cells > st.turn.moveLeft) return `Déplacement restant : ${st.turn.moveLeft} case${st.turn.moveLeft > 1 ? 's' : ''}${st.turn.action ? ' (🏃 Courir pour aller plus loin)' : ''}.`;
      if (!confirmed) {
        const triggers = holdTriggers(st, allTokens(map, positions, 'mj'), token, to, map.cover);
        if (triggers.length) {
          ui.pending = { id: token.id, to, triggers };
          ui.attack = null;
          return 'pending';
        }
      }
    }
    if (!moveToken(token.id, to)) return 'Case occupée.';
    if (current) {
      st = spendMove(st, cells).state;
      saveInit(st);
    }
    return '';
  };
  /** Les ennemis qui tenaient la ligne tirent (leur action est consommée). */
  const resolveHolds = (moverId, triggers) => {
    const map = loadMap();
    const tokens = allTokens(map, loadPositions(map), 'mj');
    const target = tokens.find(t => t.id === moverId);
    if (!target) return;
    const st = loadInit();
    const items = [];
    let log = readLog();
    for (const tr of triggers) {
      const h = tokens.find(t => t.id === tr.holder);
      if (!h) continue;
      delete st.stances[h.id];
      const preview = attackPreview(h.fighter, tr.weapon, target.fighter, tr.cells, 'single');
      if (!preview.ok) continue;
      const res = resolveAttack(preview, target.fighter);
      const sum = attackSummary(preview, res);
      items.push({ holder: h.label, target: moverId, targetLabel: target.label, weapon: preview.weapon.name, res, sum, applied: false });
      const fx = { id: fxId(), kind: 'shot', melee: !preview.kind?.ranged, hit: res.hit, from: { col: h.col, row: h.row }, to: { col: tr.cell.col, row: tr.cell.row }, target: target.id, dmg: res.hpLoss || 0, text: !res.hit ? 'Raté' : res.hpLoss ? `−${res.hpLoss}` : 'Armure' };
      play(shotFx(cellPos, fx, 0), fx);
      log = [{ who: h.label, label: `🎯 Ligne tenue : ${preview.weapon.name} → ${target.label}`, detail: sum.text, outcome: sum.outcome, at: Date.now(), fx }, ...log];
    }
    saveInit(st);
    localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(0, 40)));
    ui.reaction = items.length ? { items } : null;
  };
  const afterMove = (msg, label) => {
    if (msg && msg !== 'pending') ui.flash = msg;
    else if (!msg && label) ui.flash = label;
  };

  const fireBlast = (map, from) => {
    const a = ui.attack;
    const preview = blastFor(from, a);
    if (!preview.ok || preview.weapon.qty === 0) return;
    const st = loadInit();
    if (st.active && st.order.some(e => e.id === from.id)) {
      const quick = quickAttack(preview.weapon, a.mode || 'single');
      if (turnOf(st) !== from.id || !canAttack(st, quick)) return render();
      saveInit(spendAttack(st, quick).state);
    }
    const roll = 1 + Math.floor(Math.random() * 10);
    const extra = roll === 10 ? 1 + Math.floor(Math.random() * 10) : roll === 1 ? -(1 + Math.floor(Math.random() * 10)) : 0;
    const total = preview.base + roll + extra;
    const hit = total > preview.dv;
    const center = hit ? a.cell : scatter(a.cell);
    const grenade = grenadeById(preview.weapon.grenade || (preview.weapon.kind === 'grenade' ? a.grenade : 'explosive'));
    const targets = allTokens(map, loadPositions(map), 'mj').filter(t => t.fighter);
    const blast = resolveBlast({ total, center, targets, cover: map.cover, grenade, damage: grenade.damage ? preview.weapon.kind === 'rocket' ? preview.weapon.damage || '8d6' : grenade.damage : '' });
    blast.center = center;
    blast.grenade = grenade.id;
    const text = `${preview.base} + d10 (${roll}${extra ? (extra > 0 ? ' +' : ' ') + extra : ''}) = ${total} contre DD ${preview.dv}${hit ? '' : ' · dévie'}`;
    const at = Date.now();
    ui.attack = { ...a, result: { hit, text, blast, applied: false, at, die: roll } };
    const fx = {
      id: fxId(), kind: 'blast', from: { col: from.col, row: from.row }, to: { col: center.col, row: center.row }, smoke: !!blast.smoke, damage: blast.damage || 0,
      hits: blast.results.map(x => {
        const t = targets.find(y => y.id === x.id);
        const text = x.dodged ? 'Esquive' : x.covered ? '🧱' : x.hpLoss ? `−${x.hpLoss}` : x.failed ? (GRENADE_CONDITIONS[blast.grenade] || []).map(k => CONDITIONS[k].icon).join('') || '✗' : x.check ? 'Résiste' : '0';
        return { id: x.id, cell: { col: t.col, row: t.row }, text, dmg: x.hpLoss || 0, effect: !!x.failed };
      }),
    };
    play(blastFx(cellPos, fx, ROLL_MS), { ...fx, mine: true });
    if (preview.weapon.slot !== undefined && PLAYERS.includes(from.id)) {
      // Une grenade de moins sur la fiche du joueur.
      const sheet = loadSheet(from.id);
      const w = sheet.weapons[preview.weapon.slot];
      if (w?.kind === 'thrown') w.qty = Math.max(0, (w.qty || 0) - 1);
      localStorage.setItem(sheetKey(from.id), JSON.stringify(normalizeSheet(sheet)));
    }
    const names = blast.results.filter(x => x.hpLoss).map(x => `${targets.find(t => t.id === x.id)?.label} −${x.hpLoss}`).join(', ');
    const log = [{ who: from.label, label: `🧨 ${preview.weapon.name} (${grenade.name})`, detail: `${text}${blast.damage ? ` · ${blast.damage} dégâts` : ''}${names ? ` · ${names}` : ''}`, outcome: hit ? 'réussite' : 'échec', at, fx }, ...readLog()].slice(0, 40);
    localStorage.setItem(LOG_KEY, JSON.stringify(log));
    render();
  };

  const fire = () => {
    const map = loadMap();
    const tokens = allTokens(map, loadPositions(map), profile);
    const from = tokens.find(t => t.id === ui.attack.from);
    if (from?.fighter.weapons[ui.attack.weapon]?.explosive) return ui.attack.cell ? fireBlast(map, from) : undefined;
    const target = tokens.find(t => t.id === ui.attack.target);
    if (!from || !target) return;
    const preview = previewFor(from, ui.attack, target);
    if (!preview.ok) return;
    const st = loadInit();
    if (st.active && st.order.some(e => e.id === from.id)) {
      const quick = quickAttack(preview.weapon, ui.attack.mode || 'single');
      if (turnOf(st) !== from.id || !canAttack(st, quick)) return render();
      saveInit(spendAttack(st, quick).state);
    }
    const block = !preview.opposed && blockingCover(map.cover, from, target);
    let res;
    let sum;
    let cover = null;
    if (block) {
      // Le tir touche le décor : pas d'armure ni de blessure critique, l'excédent est perdu.
      res = resolveAttack(preview, { ...target.fighter, spBody: 0 });
      const type = coverType(block.type);
      const roll = attackSummary(preview, res).text.split(' · ')[0];
      if (res.hit) {
        cover = { id: block.id, ...damageCover(block, res.damage, preview.kind?.id) };
        sum = { outcome: 'réussite', text: `${roll} · ${type.name} : ${cover.immune ? 'insensible aux coups' : `${res.damage} dégâts, ${cover.before} → ${cover.after} PV${cover.destroyed ? ' (détruit)' : ''}`}` };
      } else {
        cover = { id: block.id, immune: false, damage: 0 };
        sum = { outcome: 'échec', text: `${roll} · Raté` };
      }
    } else {
      res = resolveAttack(preview, target.fighter);
      sum = attackSummary(preview, res);
    }
    const at = Date.now();
    ui.attack = { ...ui.attack, result: { res, sum, applied: false, cover, at } };
    const fx = {
      id: fxId(), kind: 'shot', melee: !preview.kind?.ranged, hit: res.hit,
      from: { col: from.col, row: from.row }, to: block ? { col: block.col, row: block.row } : { col: target.col, row: target.row },
      target: block ? '' : target.id, dmg: block ? 0 : res.hpLoss || 0,
      text: !res.hit ? (preview.opposed ? 'Esquive' : 'Raté') : block ? (cover.immune ? '🧱' : `🧱 −${cover.damage}`) : res.hpLoss ? `−${res.hpLoss}` : 'Armure',
    };
    play(shotFx(cellPos, fx, ROLL_MS), { ...fx, mine: true });
    const log = [{ who: from.label, label: `${preview.weapon.name} → ${target.label}${block ? ' (à couvert)' : ''}`, detail: sum.text, outcome: sum.outcome, at, fx }, ...readLog()].slice(0, 40);
    localStorage.setItem(LOG_KEY, JSON.stringify(log));
    render();
  };
  const applyTo = (id, res) => {
    if (res.hpLoss > 0) saveInit(wake(loadInit(), id));
    if (PLAYERS.includes(id)) {
      const sheet = loadSheet(id);
      const loc = res.location === 'head' ? 'head' : 'body';
      sheet.hp -= res.hpLoss;
      sheet.armor[loc].sp = Math.max(0, sheet.armor[loc].sp - (res.ablate || 0));
      localStorage.setItem(sheetKey(id), JSON.stringify(normalizeSheet(sheet)));
    } else {
      const map = loadMap();
      const t = map.tokens.find(x => x.id === id);
      if (!t) return;
      const key = res.location === 'head' ? 'spHead' : 'spBody';
      t.profile.hp -= res.hpLoss;
      t.profile[key] = Math.max(0, t.profile[key] - (res.ablate || 0));
      saveMap(map);
    }
  };
  const applyDamage = () => {
    const { res, cover, blast } = ui.attack.result;
    if (blast) {
      for (const x of blast.results) if (x.hpLoss) applyTo(x.id, { hpLoss: x.hpLoss, ablate: x.ablate || 0 });
      const map = loadMap();
      for (const h of blast.coverHits) {
        const c = map.cover.find(y => y.id === h.id);
        if (c) c.hp = h.after;
      }
      saveMap(map);
      let st = loadInit();
      for (const x of blast.results) {
        if (x.hpLoss) st = wake(st, x.id);
        for (const k of x.failed ? GRENADE_CONDITIONS[blast.grenade] || [] : []) st = addCondition(st, x.id, k);
      }
      if (st.active) {
        for (const x of blast.results) if (x.burning) st = ignite(st, x.id);
        if (blast.smoke) st = addSmoke(st, blast.center);
      }
      saveInit(st);
      ui.attack = { ...ui.attack, result: { ...ui.attack.result, applied: true } };
      return render();
    }
    if (cover) {
      const map = loadMap();
      const c = map.cover.find(x => x.id === cover.id);
      if (c) c.hp = cover.after;
      saveMap(map);
      ui.attack = { ...ui.attack, result: { ...ui.attack.result, applied: true } };
      return render();
    }
    applyTo(ui.attack.target, res);
    ui.attack = { ...ui.attack, result: { ...ui.attack.result, applied: true } };
    render();
  };

  /* ---------- Décors (MJ) ---------- */
  const tokenCells = map => new Set(allTokens(map, loadPositions(map), 'mj').map(t => `${t.col},${t.row}`));
  const inGrid = (map, c) => {
    const g = grid(map);
    return c.col >= 0 && c.row >= 0 && c.col < g.cols && c.row < g.rows;
  };
  const addCover = (map, type, cells) => {
    const busy = tokenCells(map);
    for (const c of cells) {
      if (!inGrid(map, c) || busy.has(`${c.col},${c.row}`)) continue;
      const old = coverAt(map.cover, c);
      if (old) Object.assign(old, { type, hp: coverType(type).hp });
      else map.cover.push({ id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, type, ...c, hp: coverType(type).hp });
    }
  };
  const paintPreview = (map, cells, erase) => {
    const cell = cellSize(map);
    const color = erase ? '#ff4d6d' : coverType(ui.brush)?.color || '#fff';
    return cells.map(c => `<rect class="bt-paint" x="${map.offX + c.col * cell}" y="${map.offY + c.row * cell}" width="${cell}" height="${cell}" style="fill:${color};stroke:${color}"/>`).join('');
  };
  const updateCover = change => {
    const map = loadMap();
    const c = map.cover.find(x => x.id === ui.cover);
    if (!c) return;
    change(c, map);
    saveMap(map);
    render();
  };

  // Glisser un matériau de la palette sur la carte (toucher sans glisser = choisir le pinceau).
  let chipDrag = null;
  root.addEventListener('pointerdown', event => {
    const chip = event.target.closest('[data-bt-brush]');
    if (!chip) return;
    event.preventDefault();
    chip.setPointerCapture(event.pointerId);
    chipDrag = { id: event.pointerId, type: chip.dataset.btBrush, sx: event.clientX, sy: event.clientY, moved: false, ghost: null };
  });
  root.addEventListener('pointermove', event => {
    if (!chipDrag || event.pointerId !== chipDrag.id) return;
    if (!chipDrag.moved && Math.hypot(event.clientX - chipDrag.sx, event.clientY - chipDrag.sy) > 6 && chipDrag.type !== 'erase') {
      chipDrag.moved = true;
      chipDrag.ghost = document.createElement('div');
      chipDrag.ghost.className = 'bt-ghost';
      chipDrag.ghost.style.setProperty('--c', coverType(chipDrag.type).color);
      document.body.append(chipDrag.ghost);
    }
    if (chipDrag.ghost) chipDrag.ghost.style.transform = `translate(${event.clientX - 22}px, ${event.clientY - 22}px)`;
  });
  const endChip = event => {
    if (!chipDrag || event.pointerId !== chipDrag.id) return;
    const d = chipDrag;
    chipDrag = null;
    d.ghost?.remove();
    if (event.type === 'pointercancel') return;
    if (!d.moved) {
      ui.brush = ui.brush === d.type ? '' : d.type;
      return render();
    }
    const r = els().svg.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) return;
    const map = loadMap();
    const p = toWorld(event.clientX, event.clientY);
    const cell = cellAt(map, p.x, p.y);
    addCover(map, d.type, [cell]);
    saveMap(map);
    const placed = coverAt(map.cover, cell);
    if (placed) {
      ui.cover = placed.id;
      ui.selected = '';
    }
    render();
  };
  root.addEventListener('pointerup', endChip);
  root.addEventListener('pointercancel', endChip);

  // Bulle d'info : déplaçable par sa poignée, gardée dans le plateau.
  let bubbleDrag = null;
  root.addEventListener('pointerdown', event => {
    const grip = event.target.closest('[data-bt-grip]');
    if (!grip || event.target.closest('button')) return;
    const box = grip.parentElement;
    event.preventDefault();
    grip.setPointerCapture(event.pointerId);
    bubbleDrag = { id: event.pointerId, box, sx: event.clientX, sy: event.clientY, x0: box.offsetLeft, y0: box.offsetTop };
  });
  root.addEventListener('pointermove', event => {
    if (!bubbleDrag || event.pointerId !== bubbleDrag.id) return;
    const { box } = bubbleDrag;
    const stage = box.parentElement;
    const x = Math.max(0, Math.min(stage.clientWidth - box.offsetWidth, bubbleDrag.x0 + event.clientX - bubbleDrag.sx));
    const y = Math.max(0, Math.min(stage.clientHeight - 40, bubbleDrag.y0 + event.clientY - bubbleDrag.sy));
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    ui.bubble = { x, y };
  });
  const endBubble = event => {
    if (bubbleDrag && event.pointerId === bubbleDrag.id) bubbleDrag = null;
  };
  root.addEventListener('pointerup', endBubble);
  root.addEventListener('pointercancel', endBubble);

  root.addEventListener('pointerdown', event => {
    const { svg } = els();
    if (!svg || !svg.contains(event.target)) return;
    event.preventDefault();
    svg.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = { type: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y) };
      els().over.innerHTML = '';
      return;
    }
    const map = loadMap();
    const p = toWorld(event.clientX, event.clientY);
    const cell = cellAt(map, p.x, p.y);
    const tokenEl = event.target.closest('[data-token]');
    const token = tokenEl && tokenById(tokenEl.dataset.token);
    const coverEl = event.target.closest('[data-cover]');
    if (ui.decor && profile === 'mj') {
      if (coverEl && ui.brush !== 'erase') {
        gesture = { type: 'coverdrag', id: coverEl.dataset.cover, to: cell, moved: false, sx: event.clientX, sy: event.clientY };
        return;
      }
      if (ui.brush) {
        gesture = { type: 'paint', cells: [cell], keys: new Set([`${cell.col},${cell.row}`]) };
        els().over.innerHTML = paintPreview(map, gesture.cells, ui.brush === 'erase');
        return;
      }
    }
    if (ui.tool === 'measure') {
      gesture = { type: 'measure', from: cell };
      return;
    }
    if (token && canMove(profile, token) && !ui.placing && !ui.attack) {
      gesture = { type: 'drag', token, from: { col: token.col, row: token.row }, to: cell, moved: false, sx: event.clientX, sy: event.clientY };
      return;
    }
    gesture = { type: 'pan', sx: event.clientX, sy: event.clientY, tx: ui.view.tx, ty: ui.view.ty, moved: false, token: token?.id || '', cover: coverEl?.dataset.cover || '', cell };
  });

  root.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const map = loadMap();
    if (gesture.type === 'pinch' && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt(dist / gesture.dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
      gesture.dist = dist;
      return;
    }
    const p = toWorld(event.clientX, event.clientY);
    const cell = cellAt(map, p.x, p.y);
    const { over, under } = els();
    if (gesture.type === 'paint') {
      const key = `${cell.col},${cell.row}`;
      if (!gesture.keys.has(key)) {
        gesture.keys.add(key);
        gesture.cells.push(cell);
        over.innerHTML = paintPreview(map, gesture.cells, ui.brush === 'erase');
      }
      return;
    }
    if (gesture.type === 'coverdrag') {
      if (Math.hypot(event.clientX - gesture.sx, event.clientY - gesture.sy) > 6) gesture.moved = true;
      if (!gesture.moved) return;
      gesture.to = cell;
      const sz = cellSize(map);
      root.querySelector(`[data-cover="${CSS.escape(gesture.id)}"]`)?.setAttribute('transform', `translate(${map.offX + cell.col * sz} ${map.offY + cell.row * sz})`);
      return;
    }
    if (gesture.type === 'measure') {
      over.innerHTML = rulerSvg(map, gesture.from, cell);
      setInfo(distanceLabel(gesture.from, cell));
      return;
    }
    if (gesture.type === 'drag') {
      if (Math.hypot(event.clientX - gesture.sx, event.clientY - gesture.sy) > 6) gesture.moved = true;
      if (!gesture.moved) return;
      gesture.to = cell;
      const c = cellCenter(map, cell);
      root.querySelector(`[data-token="${CSS.escape(gesture.token.id)}"]`)?.setAttribute('transform', `translate(${c.x} ${c.y})`);
      under.innerHTML = zonesSvg(map, { ...gesture.token, ...gesture.from, zone: combatZone(loadInit(), gesture.token) }, null);
      over.innerHTML = rulerSvg(map, gesture.from, cell);
      const d = distance(gesture.from, cell);
      setInfo(`${distanceLabel(gesture.from, cell)}${gesture.token.move ? ` · ${movePace(d.cells, gesture.token.move)}` : ''}`);
      return;
    }
    if (gesture.type === 'pan') {
      const dx = event.clientX - gesture.sx;
      const dy = event.clientY - gesture.sy;
      if (Math.hypot(dx, dy) > 6) gesture.moved = true;
      ui.view = { ...ui.view, tx: gesture.tx + dx, ty: gesture.ty + dy };
      applyView();
    }
  });

  const end = event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    const g = gesture;
    if (pointers.size > 0) return;
    gesture = null;
    if (!g || g.type === 'pinch') return;
    if (g.type === 'measure') return;
    if (g.type === 'paint') {
      const map = loadMap();
      if (ui.brush === 'erase') {
        map.cover = map.cover.filter(c => !g.keys.has(`${c.col},${c.row}`));
        if (!map.cover.some(c => c.id === ui.cover)) ui.cover = '';
      } else addCover(map, ui.brush, g.cells);
      saveMap(map);
      return render();
    }
    if (g.type === 'coverdrag') {
      const map = loadMap();
      const c = map.cover.find(x => x.id === g.id);
      if (c && g.moved) {
        const busy = tokenCells(map);
        const other = coverAt(map.cover, g.to);
        if (inGrid(map, g.to) && !busy.has(`${g.to.col},${g.to.row}`) && (!other || other.id === c.id)) Object.assign(c, g.to);
        else setInfo('Case occupée.');
        saveMap(map);
      }
      ui.cover = g.moved || ui.cover !== g.id ? g.id : '';
      ui.selected = '';
      ui.attack = null;
      return render();
    }
    if (g.type === 'drag') {
      if (g.moved) {
        afterMove(tryMove(g.token, g.to), '');
        ui.selected = g.token.id;
      } else ui.selected = ui.selected === g.token.id ? '' : g.token.id;
      ui.cover = '';
      return render();
    }
    if (g.type === 'pan' && !g.moved) {
      const map = loadMap();
      if (ui.placing) {
        const positions = loadPositions(map);
        const cell = occupied(map, positions, g.cell, profile) ? freeCellNear(map, positions, g.cell) : g.cell;
        localStorage.setItem(posKey(profile), JSON.stringify(cell));
        ui.placing = false;
        ui.selected = profile;
        return render();
      }
      if (ui.attack && tokenById(ui.attack.from)?.fighter.weapons[ui.attack.weapon]?.explosive) {
        ui.attack = { ...ui.attack, cell: g.cell, result: null };
        return render();
      }
      if (ui.attack && g.token && g.token !== ui.attack.from) {
        const target = tokenById(g.token);
        if (target?.fighter) {
          ui.attack = { ...ui.attack, target: g.token, result: null };
          return render();
        }
      }
      if (ui.attack) return;
      if (g.token) {
        ui.selected = ui.selected === g.token ? '' : g.token;
        ui.cover = '';
        return render();
      }
      if (g.cover && !(ui.selected && canMove(profile, tokenById(ui.selected) || {}))) {
        ui.cover = ui.cover === g.cover ? '' : g.cover;
        return render();
      }
      const sel = ui.selected && tokenById(ui.selected);
      if (sel && canMove(profile, sel)) {
        afterMove(tryMove(sel, g.cell), `${sel.label || 'Jeton'} : ${distanceLabel(sel, g.cell)}`);
        return render();
      }
      if (ui.selected || ui.cover) {
        ui.selected = '';
        ui.cover = '';
        render();
      }
    }
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('wheel', event => {
    if (!els().svg?.contains(event.target)) return;
    event.preventDefault();
    zoomAt(event.deltaY < 0 ? 1.15 : 1 / 1.15, event.clientX, event.clientY);
  }, { passive: false });

  root.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b) return;
    const ds = b.dataset;
    if (ds.btZoom) {
      const r = els().svg.getBoundingClientRect();
      return zoomAt(Number(ds.btZoom), r.left + r.width / 2, r.top + r.height / 2);
    }
    if ('btFit' in ds) return fit();
    if ('btCoverView' in ds) {
      localStorage.setItem(COVER_VIEW_KEY, coverShown() ? 'off' : 'on');
      ui.decor = false;
      ui.brush = '';
      ui.cover = '';
      return render();
    }
    if ('btDecor' in ds) {
      ui.decor = !ui.decor;
      if (ui.decor) localStorage.setItem(COVER_VIEW_KEY, 'on');
      ui.brush = '';
      ui.tool = '';
      return render();
    }
    if (ds.btCoverHp) return updateCover(c => {
      const max = coverType(c.type).hp;
      c.hp = ds.btCoverHp === 'reset' ? max : Math.max(0, Math.min(max, c.hp + Number(ds.btCoverHp)));
    });
    if ('btCoverDelete' in ds) {
      return updateCover((c, map) => {
        map.cover = map.cover.filter(x => x.id !== c.id);
        ui.cover = '';
      });
    }
    if ('btClose' in ds) {
      ui.pending = null;
      ui.reaction = null;
      ui.cover = '';
      ui.selected = '';
      ui.attack = null;
      return render();
    }
    if (ds.btTurn) {
      if (ui.attack) return;
      ui.selected = ds.btTurn;
      ui.cover = '';
      return render();
    }
    if ('btCombat' in ds) {
      const fighters = Object.values(combatFighters());
      if (!fighters.length) {
        ui.flash = 'Posez d’abord des personnages sur la carte.';
        return render();
      }
      const st = startCombat(fighters, Math.random, loadInit().conditions);
      saveInit(st);
      Object.assign(ui, { ending: false, pending: null, reaction: null, attack: null, decor: false, cover: '', selected: turnOf(st) });
      return render();
    }
    if ('btCombatEnd' in ds) {
      if (!b.classList.contains('warn')) {
        b.classList.add('warn');
        b.textContent = 'Terminer ? Touchez encore';
        return;
      }
      localStorage.removeItem(INIT_KEY);
      Object.assign(ui, { ending: false, pending: null, reaction: null });
      return render();
    }
    if ('btRun' in ds) {
      const st = loadInit();
      const f = combatFighters()[turnOf(st)];
      if (!canPlay(st) || !f) return;
      saveInit(runAction(st, f.move));
      ui.selected = f.id;
      return render();
    }
    if ('btSandevistan' in ds || 'btExtinguish' in ds) {
      let st = loadInit();
      if (!canPlay(st) || !st.turn?.action) return;
      const id = turnOf(st);
      st = spendAction(st).state;
      st = 'btSandevistan' in ds ? boost(st, id) : extinguish(st, id);
      saveInit(st);
      ui.flash = 'btSandevistan' in ds ? 'Sandevistan : +3 à l’initiative pour une minute (recharge 1 h).' : 'Feu éteint.';
      return render();
    }
    if ('btEndOpen' in ds) {
      ui.ending = true;
      return render();
    }
    if ('btEndCancel' in ds) {
      ui.ending = false;
      return render();
    }
    if (ds.btEnd) {
      const st = loadInit();
      if (!canPlay(st)) return;
      const weapon = Number(root.querySelector('[data-bt-hold-weapon]')?.value || 0);
      const stance = ds.btEnd === 'none' ? null : { kind: ds.btEnd, weapon };
      const ending = turnOf(st);
      if (st.burning?.[ending]) {
        applyTo(ending, { hpLoss: 2, ablate: 0 });
        ui.flash = `🔥 ${tokenById(ending)?.label || 'Le personnage'} brûle : −2 PV.`;
      }
      const next = endTurn(st, combatFighters(), stance);
      saveInit(next);
      const nextTok = tokenById(turnOf(next));
      Object.assign(ui, { ending: false, attack: null, cover: '', selected: nextTok && canMove(profile, nextTok) ? nextTok.id : '' });
      return render();
    }
    if ('btCrossGo' in ds && ui.pending) {
      const p = ui.pending;
      ui.pending = null;
      const token = tokenById(p.id);
      const msg = token ? tryMove(token, p.to, true) : 'Jeton introuvable.';
      if (msg) ui.flash = msg;
      else resolveHolds(p.id, p.triggers);
      return render();
    }
    if ('btCrossCancel' in ds) {
      ui.pending = null;
      return render();
    }
    if (ds.btReactApply !== undefined && ui.reaction) {
      const it = ui.reaction.items[Number(ds.btReactApply)];
      if (it && !it.applied) {
        applyTo(it.target, it.res);
        it.applied = true;
      }
      return render();
    }
    if ('btReactClose' in ds) {
      ui.reaction = null;
      return render();
    }
    if (ds.btTool) {
      ui.tool = ui.tool === ds.btTool ? '' : ds.btTool;
      ui.placing = false;
      ui.decor = false;
      return render();
    }
    if ('btPlace' in ds) {
      ui.placing = !ui.placing;
      ui.tool = '';
      return render();
    }
    if ('btCoverClear' in ds) {
      const map = loadMap();
      if (!map.cover.length) return setInfo('Aucun décor à effacer.');
      if (!b.classList.contains('warn')) {
        b.classList.add('warn');
        b.querySelector('b').textContent = `Effacer ${map.cover.length} ? Touchez encore`;
        return;
      }
      map.cover = [];
      saveMap(map);
      ui.cover = '';
      ui.brush = '';
      ui.flash = 'Décors effacés.';
      return render();
    }
    if ('btPresets' in ds) {
      ui.presets = !ui.presets;
      return render();
    }
    if (ds.btPresetLoad) {
      const data = read(presetKey(ds.btPresetLoad));
      if (!data) return setInfo('Preset introuvable (pas encore synchronisé ?).');
      if (!b.classList.contains('warn')) {
        b.classList.add('warn');
        b.textContent = 'Remplacer la table ?';
        return;
      }
      const name = normalizePresetIndex(read(PRESETS_KEY)).find(p => p.id === ds.btPresetLoad)?.name || 'Preset';
      saveMap(presetToMap(data));
      Object.assign(ui, { presets: false, selected: '', cover: '', attack: null, view: null, flash: `« ${name} » chargé.` });
      return render();
    }
    if (ds.btPresetDel) {
      if (!b.classList.contains('warn')) {
        b.classList.add('warn');
        b.textContent = 'Sûr ?';
        return;
      }
      localStorage.removeItem(presetKey(ds.btPresetDel));
      localStorage.setItem(PRESETS_KEY, JSON.stringify(removePreset(read(PRESETS_KEY), ds.btPresetDel)));
      return render();
    }
    if ('btSettings' in ds) {
      ui.settings = !ui.settings;
      return render();
    }
    if (ds.btCols) {
      const map = loadMap();
      map.cols = Math.min(80, Math.max(4, map.cols + Number(ds.btCols)));
      saveMap(normalizeMap(map));
      return render();
    }
    if ('btEncounter' in ds) {
      ui.encounter = !ui.encounter;
      return render();
    }
    if (ds.btEncPlayers) {
      ui.encPlayers = Math.min(8, Math.max(1, ui.encPlayers + Number(ds.btEncPlayers)));
      return render();
    }
    if ('btEncGo' in ds) {
      const map = loadMap();
      const r = els().svg.getBoundingClientRect();
      const c = toWorld(r.left + r.width / 2, r.top + r.height / 2);
      const res = addToMap(map, loadPositions(map), encounterRoster(encounterById(ui.encId), ui.encPlayers), { hidden: ui.encHidden, center: cellAt(map, c.x, c.y) });
      saveMap(res.map);
      ui.encounter = false;
      ui.flash = res.added.length ? `${res.added.length} PNJ déployés${ui.encHidden ? ' (cachés : 👁 pour les révéler)' : ''}.${res.skipped ? ` ${res.skipped} en trop : 60 jetons maximum.` : ''}` : 'Plateau plein : 60 jetons maximum.';
      return render();
    }
    if (ds.btAdd) {
      const map = loadMap();
      const r = els().svg.getBoundingClientRect();
      const c = toWorld(r.left + r.width / 2, r.top + r.height / 2);
      const cell = freeCellNear(map, loadPositions(map), cellAt(map, c.x, c.y));
      const count = map.tokens.filter(t => t.kind === ds.btAdd).length + 1;
      const token = { id: `n${Date.now().toString(36)}`, kind: ds.btAdd, label: ds.btAdd === 'marker' ? String(count) : `${NPC_PRESETS[0].name} ${count}`.slice(0, 24), color: ds.btAdd === 'marker' ? TOKEN_COLORS[1] : TOKEN_COLORS[0], ...cell, hidden: false };
      map.tokens.push(token);
      saveMap(map);
      ui.selected = token.id;
      return render();
    }
    if (ds.btWeapon) {
      ui.attack = { from: ui.selected, weapon: Number(ds.btWeapon), mode: 'single', target: '', cell: null, grenade: 'explosive', result: null };
      ui.tool = '';
      return render();
    }
    if (ds.btCond && profile === 'mj' && ui.selected) {
      const st = loadInit();
      saveInit(hasCondition(st, ui.selected, ds.btCond) ? removeCondition(st, ui.selected, ds.btCond) : addCondition(st, ui.selected, ds.btCond));
      return render();
    }
    if (ds.btMode && ui.attack) {
      ui.attack = { ...ui.attack, mode: ds.btMode, result: null };
      return render();
    }
    if ('btCancel' in ds) {
      ui.attack = null;
      return render();
    }
    if ('btFire' in ds && ui.attack) return fire();
    if ('btApply' in ds && ui.attack?.result) return applyDamage();
    if (ds.btHp) return updateToken(t => {
      const max = presetById(t.profile.preset).hp;
      t.profile.hp = ds.btHp === 'reset' ? max : Math.min(max, t.profile.hp + Number(ds.btHp));
      if (ds.btHp === 'reset') t.profile = normalizeProfile({ preset: t.profile.preset });
    });
    if (ds.btColor) return updateToken(t => (t.color = ds.btColor));
    if ('btHide' in ds) return updateToken(t => (t.hidden = !t.hidden));
    if ('btDelete' in ds) {
      return updateToken((t, map) => {
        map.tokens = map.tokens.filter(x => x.id !== t.id);
        ui.selected = '';
      });
    }
    if ('btClear' in ds) {
      if (!b.classList.contains('warn')) {
        b.classList.add('warn');
        b.textContent = 'Tout retirer ? Touchez encore';
        return;
      }
      localStorage.setItem(MAP_KEY, JSON.stringify(normalizeMap(null)));
      PLAYERS.forEach(p => localStorage.removeItem(posKey(p)));
      ui.selected = '';
      return render();
    }
  });

  root.addEventListener('change', async event => {
    const el = event.target;
    if (el.matches('[data-bt-upload]') && el.files?.[0]) {
      try {
        const img = await shrinkMap(el.files[0]);
        const map = loadMap();
        saveMap(normalizeMap({ ...map, ...img, offX: 0, offY: 0 }));
        ui.settings = true;
      } catch {
        setInfo('Image illisible.');
      }
      return render();
    }
    if (el.matches('[data-bt-enc]')) {
      ui.encId = el.value;
      return render();
    }
    if (el.matches('[data-bt-enc-hidden]')) {
      ui.encHidden = el.checked;
      return;
    }
    if (el.matches('[data-bt-grenade]') && ui.attack) {
      ui.attack = { ...ui.attack, grenade: el.value, result: null };
      return render();
    }
    if (el.matches('[data-bt-cover-type]')) return updateCover(c => Object.assign(c, { type: el.value, hp: coverType(el.value).hp }));
    if (el.matches('[data-bt-label]')) return updateToken(t => (t.label = el.value.slice(0, 24)));
    if (el.matches('[data-bt-preset]')) return updateToken(t => {
      const was = presetById(t.profile.preset).name;
      t.profile = normalizeProfile({ preset: el.value });
      if (!t.label || t.label.startsWith(was) || /^PNJ \d+$/.test(t.label)) t.label = presetById(el.value).name.slice(0, 24);
    });
    if (el.matches('[data-bt-library]') && el.value) {
      const npc = loadNPCs().find(n => n.id === el.value);
      if (!npc) return;
      return updateToken(t => {
        t.label = (npc.nickname || [npc.firstName, npc.lastName].filter(Boolean).join(' ') || t.label).slice(0, 24);
        if (/^data:image\/(jpeg|png|webp);base64,/.test(npc.portrait || '') && npc.portrait.length < 150000) t.portrait = npc.portrait;
      });
    }
  });
  root.addEventListener('submit', event => {
    if (!event.target.matches('[data-bt-preset-form]')) return;
    event.preventDefault();
    const res = makePreset(read(PRESETS_KEY), loadMap(), ui.presetName);
    try {
      localStorage.setItem(presetKey(res.id), JSON.stringify(res.data));
      localStorage.setItem(PRESETS_KEY, JSON.stringify(res.index));
    } catch {
      localStorage.removeItem(presetKey(res.id));
      return setInfo('Mémoire pleine : supprimez un preset avant d’en enregistrer un autre.');
    }
    ui.presetName = '';
    ui.flash = `« ${res.index[0].name} » ${res.replaced ? 'mis à jour' : 'enregistré'}.`;
    render();
  });

  root.addEventListener('input', event => {
    const el = event.target;
    if (el.matches('[data-bt-preset-name]')) {
      ui.presetName = el.value;
      return;
    }
    if (!el.matches('[data-bt-off]')) return;
    const map = loadMap();
    map[el.dataset.btOff] = Number(el.value);
    saveMap(normalizeMap(map));
    // On ne redessine que le plateau pour ne pas interrompre le curseur.
    const fresh = document.createElement('div');
    fresh.innerHTML = tableHtml(profile);
    root.querySelector('[data-bt-stage]').replaceWith(fresh.querySelector('[data-bt-stage]'));
    applyView();
  });

  const onResize = () => {
    if (!root.isConnected) return;
    fit();
    placeBubble();
  };
  window.addEventListener('resize', onResize);
  const onStorage = event => {
    if (!root.isConnected) return window.removeEventListener('storage', onStorage);
    if (gesture) return;
    if (event.key === LOG_KEY) playRemote();
    if (event.key === PRESETS_KEY && ui.presets && !document.activeElement?.matches('[data-bt-preset-name]')) return render();
    if (event.key === MAP_KEY || event.key === INIT_KEY || event.key?.startsWith('fia-table-pos-') || event.key?.startsWith('fia-red-sheet-')) render();
  };
  window.addEventListener('storage', onStorage);
  requestAnimationFrame(() => (ui.view = null, render()));
  // Illustrations du bestiaire chargées après coup : on redessine (sauf geste en cours).
  const offPortrait = onPortraitReady(() => {
    if (!root.isConnected) return offPortrait();
    if (!gesture) render();
  });
  return () => {
    offPortrait();
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('resize', onResize);
  };
}

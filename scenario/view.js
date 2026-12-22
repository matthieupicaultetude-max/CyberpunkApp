// Onglet MJ « Scénario » : actes en colonnes, scènes en cartes, bibliothèque à glisser dessus.
import './scenario.css';
import { LIVE_KEY, SCENES_KEY, allScenes, thumbURL } from '../ambiance/model.js';
import { setLive } from '../ambiance/overlay.js';
import { coverType } from '../battle/cover.js';
import { MAP_KEY, PLAYERS, cellAt, cellCenter, grid, initials, normalizeMap, normalizePos, posKey } from '../battle/model.js';
import { PRESETS_KEY, normalizePresetIndex, presetKey } from '../battle/presets.js';
import { BESTIARY, CATEGORIES, ENCOUNTERS, bestiaryById, encounterRoster } from '../bestiary/data.js';
import { loadNPCs } from '../npc-ui.js';
import { placeLore } from '../place-lore.js';
import { makeDraggable } from './drag.js';
import {
  BLANK_MAP, MAX_SCENARIOS, SCENARIO_KEY, TYPES, addAct, addNpc, addScene, applyItem, buildTable, currentScenario, findScene, moveAct, moveNpc,
  moveScene, newId, normalizeScenario, normalizeStore, npcCount, removeAct, removeOne, removeScene, sceneFromItem, setLiveScene, setMap, setQty, typeById,
} from './model.js';

const INIT_KEY = 'fia-table-init-v1';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fold = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const read = key => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};

const LIBS = [['npc', 'PNJ'], ['enc', 'Rencontres'], ['map', 'Cartes'], ['amb', 'Ambiances'], ['place', 'Lieux']];

// État d'affichage propre à l'appareil.
const ui = { scene: '', lib: 'npc', q: '', libOpen: false, armed: null, launch: '', menu: false, flash: '', undo: null, link: false };

// ------------------------------------------------------------------ données

const loadStore = () => normalizeStore(read(SCENARIO_KEY));
const contactName = n => n.nickname || [n.firstName, n.lastName].filter(Boolean).join(' ') || 'PNJ';
const contacts = () => {
  try {
    return loadNPCs();
  } catch {
    return [];
  }
};
const safePortrait = p => (/^data:image\/(png|jpeg|webp);base64,/.test(p || '') ? p : '');

/** Nom et image d'un élément rangé dans une scène ; `gone` s'il a été supprimé depuis. */
const mapInfo = id => {
  if (id === BLANK_MAP) return { label: 'Grille vide' };
  const p = normalizePresetIndex(read(PRESETS_KEY)).find(x => x.id === id);
  return p ? { label: p.name } : { label: 'Carte supprimée', gone: true };
};
const ambInfo = id => {
  const s = allScenes(read(SCENES_KEY)).find(x => x.id === id);
  return s ? { label: s.name, image: thumbURL(s.video || s.music) } : { label: 'Ambiance supprimée', gone: true };
};
// Fiches qui partagent le même article du wiki.
const PLACE_NAMES = { 'maelstrom-docks': 'Docks du Maelstrom', 'petrochem-industry': 'Petrochem (site industriel)', padre: 'Padre', elcapitan: 'El Capitán' };
const placeName = id => PLACE_NAMES[id] || placeLore[id].article;
const placeInfo = id => (Object.hasOwn(placeLore, id) ? { label: placeName(id), image: placeLore[id].image } : { label: 'Lieu inconnu', gone: true });
const npcImage = (npc, lib) => (npc.src === 'c' ? safePortrait(lib.find(c => c.id === npc.ref)?.portrait) : bestiaryById(npc.ref)?.image) || '';
const sceneTitle = s => s.title.trim() || 'Scène sans titre';

const img = (src, cls = '') => (src ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" draggable="false" referrerpolicy="no-referrer" onerror="this.remove()">` : '');
const face = (label, src) => `<i class="sc-face">${esc(initials(label))}${img(src)}</i>`;

// ------------------------------------------------------------------ bibliothèque

function libItems() {
  if (ui.lib === 'npc') {
    return [
      { head: 'Vos contacts', items: contacts().map(n => ({ type: 'npc', src: 'c', ref: n.id, label: contactName(n), sub: n.className || n.affiliation, image: safePortrait(n.portrait) })) },
      ...CATEGORIES.map(c => ({
        head: c.label,
        items: BESTIARY.filter(p => p.cat === c.id).map(p => ({ type: 'npc', src: 'b', ref: p.id, label: p.name, sub: `${p.tier} · PV ${p.hp}`, image: p.image })),
      })),
    ];
  }
  if (ui.lib === 'enc') {
    return [...new Set(ENCOUNTERS.map(e => e.when))].map(when => ({
      head: when,
      items: ENCOUNTERS.filter(e => e.when === when).map(e => ({ type: 'enc', ref: e.id, label: e.name, sub: `${encounterRoster(e, PLAYERS.length).length} PNJ`, image: bestiaryById(e.members[0]?.id)?.image })),
    }));
  }
  if (ui.lib === 'map') {
    const presets = normalizePresetIndex(read(PRESETS_KEY));
    return [
      { head: '', items: [{ type: 'map', ref: BLANK_MAP, label: 'Grille vide', sub: '24 colonnes', icon: '▦' }] },
      { head: 'Vos presets', empty: 'Les cartes enregistrées dans Battlemap > Presets apparaissent ici.', items: presets.map(p => ({ type: 'map', ref: p.id, label: p.name, sub: `${p.tokens} jeton${p.tokens > 1 ? 's' : ''} · ${p.cover} décor${p.cover > 1 ? 's' : ''}`, icon: '🗺' })) },
    ];
  }
  if (ui.lib === 'amb') return [{ head: '', items: allScenes(read(SCENES_KEY)).map(s => ({ type: 'amb', ref: s.id, label: s.name, sub: s.place, image: thumbURL(s.video || s.music), icon: '♪' })) }];
  return [{ head: '', items: Object.entries(placeLore).map(([id, p]) => ({ type: 'place', ref: id, label: placeName(id), sub: '', image: p.image, icon: '⌖' })).sort((a, b) => a.label.localeCompare(b.label, 'fr')) }];
}

function libList() {
  const q = fold(ui.q.trim());
  const groups = libItems()
    .map(g => ({ ...g, items: q ? g.items.filter(i => fold(`${i.label} ${i.sub || ''} ${g.head}`).includes(q)) : g.items }))
    .filter(g => g.items.length || (g.empty && !q));
  if (!groups.length) return '<p class="sc-none">Aucun résultat.</p>';
  return groups
    .map(g => `${g.head ? `<h4>${esc(g.head)}</h4>` : ''}${g.items.length ? '' : `<p class="sc-none">${esc(g.empty)}</p>`}${g.items
      .map(i => `<button type="button" class="sc-item" data-drag="lib" data-type="${i.type}" data-src="${i.src || ''}" data-ref="${esc(i.ref)}" data-label="${esc(i.label)}" data-image="${esc(i.type === 'map' ? '' : i.image || '')}">
        <i class="sc-face">${i.icon || esc(initials(i.label))}${img(i.image)}</i><span><b>${esc(i.label)}</b>${i.sub ? `<small>${esc(i.sub)}</small>` : ''}</span></button>`)
      .join('')}`)
    .join('');
}

const library = () => `<div class="sc-lib ${ui.libOpen ? 'is-open' : ''}" role="complementary" aria-label="Bibliothèque">
    <button type="button" class="sc-lib-toggle" data-sc-lib-toggle aria-expanded="${ui.libOpen}">${ui.libOpen ? '▾ Fermer' : '▴ Bibliothèque'}</button>
    <div class="sc-lib-body">
      <div class="sc-lib-tabs" role="tablist">${LIBS.map(([id, label]) => `<button type="button" role="tab" aria-selected="${ui.lib === id}" class="${ui.lib === id ? 'is-on' : ''}" data-sc-lib="${id}">${label}</button>`).join('')}</div>
      <input type="search" class="sc-q" data-sc-q value="${esc(ui.q)}" placeholder="Chercher" aria-label="Chercher dans la bibliothèque">
      <div class="sc-lib-list" data-sc-scroll="lib">${libList()}</div>
    </div>
  </div>`;

// ------------------------------------------------------------------ tableau des actes

function sceneCard(s, live, lib) {
  const place = s.place && placeInfo(s.place);
  const t = typeById(s.type);
  const tags = [
    s.map && `<span class="${mapInfo(s.map).gone ? 'gone' : ''}">🗺 ${esc(mapInfo(s.map).label)}</span>`,
    s.ambiance && `<span class="${ambInfo(s.ambiance).gone ? 'gone' : ''}">♪ ${esc(ambInfo(s.ambiance).label)}</span>`,
  ].filter(Boolean);
  return `<article class="sc-card ${live ? 'is-live' : ''} ${s.played ? 'is-played' : ''}" data-drag="scene" data-scene="${s.id}">
    ${place?.image ? `<div class="sc-banner">${img(place.image)}<span>${esc(place.label)}</span></div>` : ''}
    <div class="sc-card-body">
      <div class="sc-card-top"><span title="${t.label}">${t.icon}</span><button type="button" class="sc-title" data-sc-open="${s.id}">${esc(sceneTitle(s))}</button>
        ${live ? '<em>EN COURS</em>' : s.played ? '<em title="Jouée">✓</em>' : ''}
        <button type="button" class="sc-play" data-sc-launch="${s.id}" data-no-drag aria-label="Lancer la scène ${esc(sceneTitle(s))}">▶</button></div>
      ${s.npcs.length ? `<div class="sc-chips">${s.npcs.map(n => `<span class="sc-chip" data-drag="npc" data-scene="${s.id}" data-npc="${n.id}" data-label="${esc(n.label)}" data-image="${esc(npcImage(n, lib))}">${face(n.label, npcImage(n, lib))}${esc(n.label)}${n.qty > 1 ? ` <b>×${n.qty}</b>` : ''}</span>`).join('')}</div>` : ''}
      ${tags.length ? `<div class="sc-tags">${tags.join('')}</div>` : ''}
    </div>
  </article>`;
}

function board(sc) {
  const lib = contacts();
  return `<div class="sc-board" data-sc-scroll="board">${sc.acts
    .map(a => `<section class="sc-act" data-act="${a.id}">
      <div class="sc-act-head" data-drag="act" data-act-id="${a.id}" data-label="${esc(a.name)}"><span class="sc-grip" aria-hidden="true">⠿</span>
        <input value="${esc(a.name)}" maxlength="40" data-sc-act-name="${a.id}" aria-label="Nom de l'acte"><small>${a.scenes.length}</small>
        ${sc.acts.length > 1 ? `<button type="button" data-sc-act-del="${a.id}" aria-label="Supprimer ${esc(a.name)}">✕</button>` : ''}</div>
      <div class="sc-cards">${a.scenes.map(s => sceneCard(s, sc.live === s.id, lib)).join('')}</div>
      <button type="button" class="sc-add" data-sc-add="${a.id}">+ Scène</button>
      ${a.scenes.length ? '' : '<p class="sc-none">ou glissez ici un lieu, un PNJ, une carte…</p>'}
    </section>`)
    .join('')}<button type="button" class="sc-add sc-add-act" data-sc-add-act>+ Acte</button></div>`;
}

// ------------------------------------------------------------------ scène ouverte

/** Contenu de la carte choisie, ou null (pas de carte, ou preset supprimé / pas encore synchronisé). */
const sceneMap = s => {
  if (!s.map) return null;
  if (s.map === BLANK_MAP) return normalizeMap(null);
  const data = read(presetKey(s.map));
  return data && normalizeMap(data);
};

function mapHtml(s, map, lib) {
  const g = grid(map);
  const spot = c => {
    const p = cellCenter(map, c);
    return `left:${((p.x / map.w) * 100).toFixed(2)}%;top:${((p.y / map.h) * 100).toFixed(2)}%;width:${((g.cell / map.w) * 100).toFixed(2)}%`;
  };
  const token = (n, i) => {
    const name = n.label + (n.qty > 1 ? ` ${i + 1}` : '');
    return { name, attrs: `data-drag="token" data-drag-now data-scene="${s.id}" data-npc="${n.id}" data-i="${i}" data-label="${esc(name)}" data-image="${esc(npcImage(n, lib))}" title="${esc(name)}"` };
  };
  const placed = [];
  const waiting = [];
  for (const n of s.npcs) {
    n.pos.forEach((c, i) => {
      const t = token(n, i);
      if (c) placed.push(`<span class="sc-token" style="${spot({ col: Math.min(c.col, g.cols - 1), row: Math.min(c.row, g.rows - 1) })}" ${t.attrs}>${face(n.label, npcImage(n, lib))}</span>`);
      else waiting.push(`<span class="sc-token wait" ${t.attrs}>${face(n.label, npcImage(n, lib))}</span>`);
    });
  }
  const cover = map.cover.map(c => {
    const p = cellCenter(map, c);
    return `<rect x="${p.x - g.cell / 2}" y="${p.y - g.cell / 2}" width="${g.cell}" height="${g.cell}" fill="${coverType(c.type).color}" fill-opacity=".65"/>`;
  });
  return `<div class="sc-map" data-sc-map style="aspect-ratio:${map.w}/${map.h}">${map.image ? `<img src="${esc(map.image)}" alt="" draggable="false">` : ''}
      <svg viewBox="0 0 ${map.w} ${map.h}" aria-hidden="true"><defs><pattern id="sc-grid" x="${map.offX}" y="${map.offY}" width="${g.cell}" height="${g.cell}" patternUnits="userSpaceOnUse"><path d="M${g.cell} 0H0V${g.cell}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2"/></pattern></defs>${cover.join('')}<rect width="100%" height="100%" fill="url(#sc-grid)"/></svg>
      ${map.tokens.map(t => `<span class="sc-token fixed" style="${spot(t)};--c:${t.color}" title="${esc(t.label)} (dans la carte)"><i class="sc-face">${esc(initials(t.label))}</i></span>`).join('')}${placed.join('')}<span class="sc-cell" hidden></span></div>
    ${waiting.length ? `<div class="sc-wait"><small>À placer sur la carte</small>${waiting.join('')}</div>` : ''}`;
}

function slot(kind, title, value, info) {
  return `<div class="sc-slot ${value ? 'is-set' : ''} ${info?.gone ? 'gone' : ''}"><button type="button" data-sc-pick="${kind}">${img(info?.image)}<span><small>${title}</small><b>${value ? esc(info.label) : 'Choisir'}</b></span></button>${value ? `<button type="button" class="sc-x" data-sc-clear="${kind}" aria-label="Retirer : ${title}">✕</button>` : ''}</div>`;
}

function npcRow(n, lib) {
  const p = bestiaryById(n.src === 'c' ? n.profile : n.ref);
  const contact = n.src === 'c' && lib.find(c => c.id === n.ref);
  const stats = `PV ${p.hp} · PA ${p.sp} · ${p.weapons[0]?.name || 'Mains nues'}`;
  return `<li class="sc-npc">${face(n.label, npcImage(n, lib))}<div><b>${esc(n.label)}</b><small>${esc(stats)}</small>
      ${n.src === 'c' ? `<label>Profil de combat <select data-sc-profile="${n.id}">${CATEGORIES.map(c => `<optgroup label="${esc(c.label)}">${BESTIARY.filter(x => x.cat === c.id).map(x => `<option value="${x.id}" ${x.id === n.profile ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>` : ''}
      ${contact?.gmNotes ? `<details><summary>Notes MJ</summary><p>${esc(contact.gmNotes)}</p></details>` : ''}</div>
    <span class="sc-step"><button type="button" data-sc-qty="-1" data-npc="${n.id}" aria-label="Moins">−</button><b>${n.qty}</b><button type="button" data-sc-qty="1" data-npc="${n.id}" aria-label="Plus">+</button></span>
    <button type="button" class="sc-x" data-sc-npc-del="${n.id}" aria-label="Retirer ${esc(n.label)}">✕</button></li>`;
}

function sceneView(sc, { scene: s, act }) {
  const lib = contacts();
  const map = sceneMap(s);
  return `<div class="sc-scene" data-scene="${s.id}" data-sc-whole>
    <div class="sc-scene-head"><button type="button" class="sc-back" data-sc-back aria-label="Retour aux actes">←</button>
      <input class="sc-name" value="${esc(s.title)}" maxlength="80" placeholder="Titre de la scène" data-sc-field="title" aria-label="Titre de la scène">
      <button type="button" class="sc-go" data-sc-launch="${s.id}">▶ Lancer</button></div>
    <div class="sc-types">${TYPES.map(t => `<button type="button" class="${t.id === s.type ? 'is-on' : ''}" data-sc-type="${t.id}">${t.icon} ${t.label}</button>`).join('')}</div>
    <div class="sc-slots">${slot('place', 'Lieu', s.place, s.place && placeInfo(s.place))}${slot('map', 'Carte', s.map, s.map && mapInfo(s.map))}${slot('amb', 'Ambiance', s.ambiance, s.ambiance && ambInfo(s.ambiance))}</div>
    ${map ? mapHtml(s, map, lib) : ''}
    <h4>PNJ ${s.npcs.length ? `<small>${npcCount(s)}</small>` : ''}</h4>
    ${s.npcs.length ? `<ul class="sc-npcs">${s.npcs.map(n => npcRow(n, lib)).join('')}</ul>` : '<button type="button" class="sc-add" data-sc-pick="npc">Glissez des PNJ ici</button>'}
    <label class="sc-text">À lire aux joueurs<textarea rows="3" maxlength="4000" data-sc-field="read">${esc(s.read)}</textarea></label>
    <label class="sc-text">Notes MJ<textarea rows="6" maxlength="8000" data-sc-field="notes">${esc(s.notes)}</textarea></label>
    <div class="sc-foot">
      <label>Acte <select data-sc-act-of>${sc.acts.map(a => `<option value="${a.id}" ${a === act ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label>
      <button type="button" data-sc-played>${s.played ? '✓ Jouée' : 'Marquer jouée'}</button>
      <button type="button" data-sc-copy>Dupliquer</button>
      <button type="button" class="danger" data-sc-del>Supprimer</button></div>
  </div>`;
}

// ------------------------------------------------------------------ cadre

function menu(store, sc) {
  return `<div class="sc-menu">${store.list.map(s => `<button type="button" class="${s.id === sc.id ? 'is-on' : ''}" data-sc-switch="${s.id}">${esc(s.name || 'Sans nom')} <small>${s.acts.reduce((n, a) => n + a.scenes.length, 0)} scènes</small></button>`).join('')}
    <div><button type="button" data-sc-new ${store.list.length >= MAX_SCENARIOS ? 'disabled' : ''}>+ Nouveau scénario</button><button type="button" class="danger" data-sc-del-scenario>Supprimer celui-ci</button></div></div>`;
}

function launchPanel(s) {
  const table = normalizeMap(read(MAP_KEY));
  const n = npcCount(s);
  const ready = !s.map || !!sceneMap(s);
  const amb = s.ambiance && ambInfo(s.ambiance);
  const busy = table.image || table.tokens.length || table.cover.length;
  const lines = [];
  if (s.map) {
    lines.push(ready
      ? `<label><input type="checkbox" name="table" checked> <span>Carte « ${esc(mapInfo(s.map).label)} »${n ? ` et ${n} PNJ` : ''} sur la battlemap${busy ? '<small>Remplace la table actuelle et arrête le combat en cours.</small>' : ''}</span></label>`
      : '<p class="gone">La carte de cette scène est introuvable : choisissez-en une autre pour la poser.</p>');
  } else if (n) lines.push(`<label><input type="checkbox" name="table" checked> <span>Ajouter ${n} PNJ à la battlemap actuelle</span></label>`);
  if (n && ready) lines.push('<label><input type="checkbox" name="hidden" checked> <span>PNJ cachés aux joueurs</span></label>');
  if (amb && !amb.gone) lines.push(`<label><input type="checkbox" name="amb" checked> <span>Ambiance « ${esc(amb.label)} » chez tous les joueurs</span></label>`);
  return `<div class="sc-modal" data-sc-modal><form class="sc-dialog" data-sc-launch-form role="dialog" aria-label="Lancer la scène"><h3>${esc(sceneTitle(s))}</h3>
    ${lines.join('') || '<p>Ni carte, ni PNJ, ni ambiance : la scène sera seulement marquée en cours.</p>'}
    <div><button type="button" data-sc-cancel>Annuler</button><button class="sc-go">▶ Lancer</button></div></form></div>`;
}

const toast = () => {
  if (ui.armed) return `<div class="sc-toast" role="status">Touchez une scène ou un acte pour « ${esc(ui.armed.label)} » <button type="button" data-sc-disarm>Annuler</button></div>`;
  if (!ui.flash) return '';
  return `<div class="sc-toast" role="status">${esc(ui.flash)}${ui.link ? ' <button type="button" data-sc-battle>Battlemap →</button>' : ''}${ui.undo ? ' <button type="button" data-sc-undo>Annuler</button>' : ''}</div>`;
};

function html() {
  const store = loadStore();
  const sc = currentScenario(store);
  const open = ui.scene && findScene(sc, ui.scene);
  if (!open) ui.scene = '';
  const launch = ui.launch && findScene(sc, ui.launch)?.scene;
  return `<div class="sc-main">
      ${open ? '' : `<div class="sc-head"><input class="sc-name" value="${esc(sc.name)}" maxlength="60" placeholder="Nom du scénario" data-sc-name aria-label="Nom du scénario"><button type="button" data-sc-menu aria-expanded="${ui.menu}">Scénarios ▾</button></div>${ui.menu ? menu(store, sc) : ''}`}
      ${open ? sceneView(sc, open) : board(sc)}
    </div>${library()}<div class="sc-trash" data-sc-trash>🗑 Retirer</div>${toast()}${launch ? launchPanel(launch) : ''}`;
}

export function scenarioView() {
  return `<section class="sc ${ui.armed ? 'is-armed' : ''}" data-scenario>${html()}</section>`;
}

// ------------------------------------------------------------------ interactions

export function bindScenario({ go } = {}) {
  const root = document.querySelector('[data-scenario]');
  if (!root) return;

  const render = () => {
    const scroll = Object.fromEntries([...root.querySelectorAll('[data-sc-scroll]')].map(el => [el.dataset.scScroll, [el.scrollLeft, el.scrollTop]]));
    root.innerHTML = html();
    root.classList.toggle('is-armed', !!ui.armed);
    root.querySelectorAll('[data-sc-scroll]').forEach(el => {
      const at = scroll[el.dataset.scScroll];
      if (at) [el.scrollLeft, el.scrollTop] = at;
    });
  };
  const say = (flash, { undo = null, link = false } = {}) => Object.assign(ui, { flash, undo, link });

  /** Écrit plusieurs clés ; en cas de mémoire pleine, tout est remis comme avant. Renvoie l'état d'avant. */
  function writeAll(values) {
    const before = Object.fromEntries(Object.keys(values).map(k => [k, localStorage.getItem(k)]));
    try {
      for (const [k, v] of Object.entries(values)) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
      return before;
    } catch {
      restore(before);
      return null;
    }
  }
  function restore(before) {
    // Suppressions d'abord, pour libérer la place.
    for (const k of Object.keys(before)) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(before)) if (v !== null) localStorage.setItem(k, v);
  }

  /** Modifie le scénario ouvert à partir d'une lecture fraîche. `message` affiche un retour avec « Annuler ». */
  function change(fn, message = '') {
    const store = loadStore();
    const res = fn(currentScenario(store), store);
    if (res === false || res === null) {
      say('Impossible : limite atteinte.');
      return res;
    }
    const before = writeAll({ [SCENARIO_KEY]: JSON.stringify(store) });
    if (!before) say('Mémoire du navigateur pleine : rien n’a été enregistré.');
    else say(message, { undo: message ? before : null });
    return res;
  }
  const changeScene = (fn, message) => change(sc => {
    const s = findScene(sc, ui.scene)?.scene;
    return s ? fn(s, sc) : false;
  }, message);

  const options = { players: PLAYERS.length };
  const putOn = (sceneId, item, cell) =>
    change(sc => {
      const s = findScene(sc, sceneId)?.scene;
      return !!s && applyItem(s, item, { ...options, cell });
    }, `« ${item.label} » ajouté.`);
  const newFrom = (actId, item, index) =>
    change(sc => addScene(sc, actId, sceneFromItem(item, options), index), 'Scène créée.');

  // ---- glisser-déposer

  const line = document.createElement('div');
  line.className = 'sc-line';
  const clearOver = () => {
    line.remove();
    root.querySelectorAll('.is-over').forEach(el => el.classList.remove('is-over'));
    const cell = root.querySelector('.sc-cell');
    if (cell) cell.hidden = true;
  };
  const mark = (el, target) => {
    el.classList.add('is-over');
    return target;
  };

  function slotIn(act, y) {
    const cards = [...act.querySelectorAll('.sc-card:not(.is-dragged)')];
    const index = cards.filter(c => y > c.getBoundingClientRect().top + c.offsetHeight / 2).length;
    if (cards[index]) cards[index].before(line);
    else act.querySelector('.sc-cards').append(line);
    return index;
  }

  function over(item, x, y) {
    clearOver();
    const el = document.elementFromPoint(x, y);
    if (!el || !root.contains(el)) return null;
    const trash = el.closest('[data-sc-trash]');
    if (trash) return item.kind === 'lib' ? null : mark(trash, { trash: true });
    if (el.closest('.sc-lib')) return null;
    if (item.kind === 'act') {
      const acts = [...root.querySelectorAll('.sc-act:not(.is-dragging)')];
      const index = acts.filter(a => x > a.getBoundingClientRect().left + a.offsetWidth / 2).length;
      return mark(acts[Math.min(index, acts.length - 1)], { index });
    }
    const act = el.closest('.sc-act');
    if (item.kind === 'scene') return act && mark(act, { act: act.dataset.act, index: slotIn(act, y) });
    const mapEl = el.closest('[data-sc-map]');
    if (mapEl && (item.kind === 'token' || item.type === 'npc')) {
      const map = sceneMap(findScene(currentScenario(loadStore()), ui.scene).scene);
      const r = mapEl.getBoundingClientRect();
      const cell = cellAt(map, ((x - r.left) / r.width) * map.w, ((y - r.top) / r.height) * map.h);
      const c = cellCenter(map, cell);
      const spot = mapEl.querySelector('.sc-cell');
      spot.hidden = false;
      spot.style.cssText = `left:${(c.x / map.w) * 100}%;top:${(c.y / map.h) * 100}%;width:${(grid(map).cell / map.w) * 100}%`;
      return { scene: ui.scene, cell };
    }
    if (item.kind === 'token') return el.closest('.sc-scene') ? { off: true } : null;
    const scene = el.closest('.sc-card, [data-sc-whole]');
    if (scene) return item.kind === 'npc' && scene.dataset.scene === item.scene ? null : mark(scene, { scene: scene.dataset.scene });
    if (item.kind === 'lib' && act) return mark(act, { act: act.dataset.act, index: slotIn(act, y) });
    return null;
  }

  function drop(item, target) {
    if (item.kind === 'lib') {
      if (target.scene) putOn(target.scene, item, target.cell);
      else newFrom(target.act, item, target.index);
    } else if (item.kind === 'scene') {
      if (target.trash) change(sc => removeScene(sc, item.scene), `« ${item.label} » supprimée.`);
      else change(sc => moveScene(sc, item.scene, target.act, target.index));
    } else if (item.kind === 'act') {
      if (target.trash) change(sc => removeAct(sc, item.act), `« ${item.label} » supprimé avec ses scènes.`);
      else change(sc => moveAct(sc, item.act, target.index));
    } else if (item.kind === 'npc') {
      if (target.trash) change(sc => dropNpc(sc, item), `« ${item.label} » retiré.`);
      else change(sc => moveNpc(sc, item.scene, item.npc, target.scene), `« ${item.label} » déplacé.`);
    } else if (item.kind === 'token') {
      if (target.trash) changeScene(s => removeOne(s, item.npc, item.i), `« ${item.label} » retiré.`);
      else changeScene(s => {
        const npc = s.npcs.find(n => n.id === item.npc);
        if (npc) npc.pos[item.i] = target.cell || null;
      });
    }
    render();
  }
  const dropNpc = (sc, item) => {
    const s = findScene(sc, item.scene)?.scene;
    if (s) s.npcs = s.npcs.filter(n => n.id !== item.npc);
  };

  const libItem = el => ({ kind: 'lib', type: el.dataset.type, src: el.dataset.src, ref: el.dataset.ref, label: el.dataset.label, image: el.dataset.image });
  const drag = makeDraggable(root, {
    start(el) {
      const ds = el.dataset;
      if (ds.drag === 'lib') return libItem(el);
      if (ds.drag === 'scene') return { kind: 'scene', scene: ds.scene, label: el.querySelector('.sc-title').textContent };
      if (ds.drag === 'act') return { kind: 'act', act: ds.actId, label: ds.label };
      return { kind: ds.drag, scene: ds.scene, npc: ds.npc, i: Number(ds.i), label: ds.label, image: ds.image };
    },
    over,
    drop,
    toggle(on, item) {
      root.classList.toggle('is-dragging', on);
      root.classList.toggle('from-lib', on && item.kind === 'lib');
      root.querySelector('.sc-act.is-dragging')?.classList.remove('is-dragging');
      if (on && item.kind === 'act') root.querySelector(`.sc-act[data-act="${item.act}"]`).classList.add('is-dragging');
      if (!on) clearOver();
    },
  });

  // ---- lancer une scène

  function launch(form) {
    const store = loadStore();
    const sc = currentScenario(store);
    const s = findScene(sc, ui.launch)?.scene;
    ui.launch = '';
    if (!s) return;
    setLiveScene(sc, s.id);
    const values = { [SCENARIO_KEY]: JSON.stringify(store) };
    let note = '';
    const table = form.get('table');
    if (table) {
      const current = normalizeMap(read(MAP_KEY));
      const target = sceneMap(s) || current;
      const positions = Object.fromEntries(PLAYERS.map(p => [p, normalizePos(read(posKey(p)), target)]));
      const res = buildTable(s, { preset: s.map && target, table: current, positions, contacts: contacts(), hidden: !!form.get('hidden') });
      values[MAP_KEY] = JSON.stringify(res.map);
      if (s.map) values[INIT_KEY] = null; // l'ordre de combat visait les anciens jetons
      if (res.skipped) note = ` ${res.skipped} PNJ en trop : 60 jetons maximum.`;
    }
    if (form.get('amb')) values[LIVE_KEY] = localStorage.getItem(LIVE_KEY); // pour « Annuler »
    const before = writeAll(values);
    if (!before) return say('Mémoire du navigateur pleine : la scène n’a pas été lancée.');
    if (form.get('amb')) setLive(s.ambiance);
    say(`« ${sceneTitle(s)} » est en cours.${note}`, { undo: before, link: !!table });
  }

  // ---- clics et saisie

  root.addEventListener('click', event => {
    const b = event.target.closest('button');
    const ds = b?.dataset || {};
    if (event.target.matches('[data-sc-modal]') || 'scCancel' in ds) {
      ui.launch = '';
      return render();
    }
    if ('scDisarm' in ds) {
      ui.armed = null;
      return render();
    }
    // Un élément choisi au toucher attend sa scène.
    if (ui.armed && event.target.closest('.sc-board')) {
      const card = event.target.closest('.sc-card');
      const act = event.target.closest('.sc-act');
      if (!card && !act) return;
      const item = ui.armed;
      ui.armed = null;
      if (card) putOn(card.dataset.scene, item);
      else newFrom(act.dataset.act, item);
      return render();
    }
    const card = event.target.closest('.sc-card');
    if (!b && card) ds.scOpen = card.dataset.scene;
    else if (!b) return;

    if (b?.matches('[data-drag="lib"]')) {
      if (ui.scene) putOn(ui.scene, libItem(b));
      else Object.assign(ui, { armed: libItem(b), libOpen: false });
    } else if (ds.scOpen) {
      Object.assign(ui, { scene: ds.scOpen, flash: '', menu: false });
      render();
      return scrollTo(0, 0);
    } else if ('scBack' in ds) Object.assign(ui, { scene: '', flash: '', libOpen: false });
    else if (ds.scLib) Object.assign(ui, { lib: ds.scLib, q: '' });
    else if (ds.scPick) Object.assign(ui, { lib: ds.scPick, q: '', libOpen: true });
    else if ('scLibToggle' in ds) ui.libOpen = !ui.libOpen;
    else if ('scMenu' in ds) ui.menu = !ui.menu;
    else if (ds.scSwitch) {
      change((_, store) => void (store.current = ds.scSwitch));
      ui.menu = false;
    } else if ('scNew' in ds) {
      change((_, store) => {
        const s = normalizeScenario({ name: 'Nouveau scénario' });
        store.list.push(s);
        store.current = s.id;
      });
      ui.menu = false;
      render();
      return root.querySelector('[data-sc-name]').select();
    } else if ('scDelScenario' in ds) {
      change((sc, store) => {
        store.list = store.list.filter(s => s !== sc);
      }, 'Scénario supprimé.');
      ui.menu = false;
    } else if (ds.scAdd) {
      const s = change(sc => addScene(sc, ds.scAdd));
      if (s) ui.scene = s.id;
      render();
      return root.querySelector('[data-sc-field="title"]')?.focus();
    } else if ('scAddAct' in ds) change(sc => addAct(sc));
    else if (ds.scActDel) change(sc => removeAct(sc, ds.scActDel), 'Acte supprimé avec ses scènes.');
    else if (ds.scLaunch) ui.launch = ds.scLaunch;
    else if (ds.scType) changeScene(s => void (s.type = ds.scType));
    else if (ds.scClear) changeScene(s => void (ds.scClear === 'map' ? setMap(s, '') : (s[ds.scClear === 'amb' ? 'ambiance' : 'place'] = '')), 'Retiré de la scène.');
    else if (ds.scQty) {
      changeScene(s => {
        const n = s.npcs.find(x => x.id === ds.npc);
        if (n) setQty(n, n.qty + Number(ds.scQty));
      });
    } else if (ds.scNpcDel) changeScene(s => void (s.npcs = s.npcs.filter(n => n.id !== ds.scNpcDel)), 'PNJ retiré.');
    else if ('scPlayed' in ds) changeScene((s, sc) => {
      s.played = !s.played;
      if (s.played && sc.live === s.id) sc.live = '';
    });
    else if ('scCopy' in ds) {
      const copy = changeScene((s, sc) => {
        const at = findScene(sc, s.id);
        return addScene(sc, at.act.id, { ...structuredClone(s), title: `${sceneTitle(s)} (copie)`.slice(0, 80), played: false, npcs: s.npcs.map(n => ({ ...n, id: newId('p') })) }, at.index + 1);
      }, 'Scène dupliquée.');
      if (copy) ui.scene = copy.id;
    } else if ('scDel' in ds) {
      changeScene((s, sc) => removeScene(sc, s.id), 'Scène supprimée.');
      ui.scene = '';
    } else if ('scUndo' in ds) {
      const live = LIVE_KEY in ui.undo;
      restore(ui.undo);
      if (live) window.dispatchEvent(new CustomEvent('fia-ambiance'));
      say('');
    } else if ('scBattle' in ds) {
      say('');
      return go?.('battlemap');
    } else return;
    render();
  });

  root.addEventListener('submit', event => {
    if (!event.target.matches('[data-sc-launch-form]')) return;
    event.preventDefault();
    launch(new FormData(event.target));
    render();
  });

  // Les textes s'enregistrent à la frappe, sans redessiner.
  root.addEventListener('input', event => {
    const el = event.target;
    if (el.matches('[data-sc-q]')) {
      ui.q = el.value;
      root.querySelector('[data-sc-scroll="lib"]').innerHTML = libList();
    } else if (el.matches('[data-sc-name]')) change(sc => void (sc.name = el.value));
    else if (el.matches('[data-sc-act-name]')) change(sc => void (sc.acts.find(a => a.id === el.dataset.scActName).name = el.value));
    else if (el.matches('[data-sc-field]')) changeScene(s => void (s[el.dataset.scField] = el.value));
    else return;
    if (ui.flash) render(); // seulement en cas d'échec d'enregistrement
    else root.querySelector('.sc-toast')?.remove();
  });
  root.addEventListener('change', event => {
    const el = event.target;
    if (el.matches('[data-sc-profile]')) changeScene(s => void (s.npcs.find(n => n.id === el.dataset.scProfile).profile = el.value));
    else if (el.matches('[data-sc-act-of]')) changeScene((s, sc) => moveScene(sc, s.id, el.value));
    else return;
    render();
  });
  root.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || drag.active()) return;
    if (ui.launch) ui.launch = '';
    else if (ui.armed) ui.armed = null;
    else return;
    render();
  });

  // Modifications venues d'un autre appareil : on ne coupe ni une saisie ni un geste.
  const onStorage = event => {
    if (!root.isConnected) return window.removeEventListener('storage', onStorage);
    if (![SCENARIO_KEY, PRESETS_KEY, SCENES_KEY, 'fia-npcs-v1'].includes(event.key)) return;
    if (event.key === SCENARIO_KEY) Object.assign(ui, { undo: null });
    if (!drag.active() && !ui.launch && !root.querySelector('input:focus, textarea:focus, select:focus')) render();
  };
  window.addEventListener('storage', onStorage);
}

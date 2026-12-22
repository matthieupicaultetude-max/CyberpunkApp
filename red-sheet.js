// Fiche de personnage Cyberpunk RED : affichage, édition, jets de dés.
// Chaque fiche est enregistrée sous fia-red-sheet-<joueur>, donc synchronisée avec la campagne :
// le MJ voit et peut corriger les fiches des joueurs en direct.
import './red-sheet.css';
import { WEAPON_KINDS } from './roll-model.js';
import { GRENADES, grenadeById } from './battle/gear.js';
import { AWARDS, MAX_LEVEL, award, buyRank, buySkill, canUndo, roleCost, skillCost, undoLast } from './progression.js';
import { ROLES, SKILLS, SKILL_GROUPS, STATS, derived, maxHp, normalizeSheet, rollCheck, skillBase, woundState } from './red-rules.js';

export const sheetKey = player => `fia-red-sheet-${player}`;
const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function loadSheet(player) {
  try {
    return normalizeSheet(JSON.parse(localStorage.getItem(sheetKey(player)) || 'null'));
  } catch {
    return normalizeSheet(null);
  }
}

function saveSheet(player, sheet) {
  localStorage.setItem(sheetKey(player), JSON.stringify(normalizeSheet(sheet)));
}

const num = (path, value, attrs = '') =>
  `<input type="number" inputmode="numeric" data-path="${path}" value="${esc(value)}" ${attrs}>`;
const txt = (path, value, attrs = '') => `<input data-path="${path}" value="${esc(value)}" ${attrs}>`;

const counter = (key, value, max, label) => `<div class="red-counter">
  <button type="button" data-step="${key}" data-delta="-1" aria-label="${label} −1">−</button>
  <strong>${value}<small>/${max}</small></strong>
  <button type="button" data-step="${key}" data-delta="1" aria-label="${label} +1">+</button>
</div>`;

const gauge = (label, value, max, cls = '') =>
  `<div class="red-gauge ${cls}"><span>${label}</span><b>${value}<small>/${max}</small></b><i><em style="width:${Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))}%"></em></i></div>`;

/** En-tête : portrait, pseudo, rôle et jauges. */
function hero(sheet) {
  const d = derived(sheet);
  const wound = woundState(sheet);
  const role = ROLES.find(([r]) => r === sheet.role);
  const initials = (sheet.handle || sheet.role || '?').trim().slice(0, 2).toUpperCase();
  return `<div class="red-hero">
    <label class="red-portrait" title="Changer le portrait">
      ${sheet.portrait ? `<img src="${sheet.portrait}" alt="">` : `<span>${esc(initials)}</span>`}
      <input type="file" accept="image/*" data-portrait hidden>
    </label>
    <div class="red-hero-id">
      ${txt('handle', sheet.handle, 'class="red-handle" maxlength="60" placeholder="Pseudo" aria-label="Pseudo"')}
      <div class="red-hero-role">
        <select data-path="role" aria-label="Rôle">${ROLES.map(([r]) => `<option ${r === sheet.role ? 'selected' : ''}>${r}</option>`).join('')}</select>
        <label class="red-rank" title="Rang de la capacité de rôle">${esc(role?.[1] || 'Capacité')} ${num('roleRank', sheet.roleRank, 'min="1" max="10" aria-label="Rang"')}</label>
      </div>
    </div>
    <div class="red-hero-bars">
      ${gauge('PV', sheet.hp, d.maxHp, 'hp ' + wound.level)}
      ${gauge('Humanité', sheet.humanity, d.maxHumanity, 'hum')}
      <div class="red-hero-chips">
        <span title="Chance"><small>Chance</small>${sheet.luck}/${sheet.stats.LUCK}</span>
        <span title="Armure tête / corps"><small>PA</small>${sheet.armor.head.sp}/${sheet.armor.body.sp}</span>
        <span title="Eurodollars"><small>eb</small>${sheet.eurodollars}</span>
      </div>
    </div>
  </div>`;
}

function vitals(sheet) {
  const d = derived(sheet);
  const wound = woundState(sheet);
  return `<section class="red-vitals">
    <div class="red-hp ${wound.level}">
      <div class="red-label">Points de vie</div>
      ${counter('hp', sheet.hp, d.maxHp, 'Points de vie')}
      <small>${esc(wound.label)} · grave sous ${d.seriouslyWounded} · sauvegarde ${d.deathSave}</small>
    </div>
    <div>
      <div class="red-label">Humanité</div>
      ${counter('humanity', sheet.humanity, d.maxHumanity, 'Humanité')}
      <small>EMP actuelle ${d.currentEmp} · cyberware −${d.cyberwareLoss}</small>
    </div>
    <div>
      <div class="red-label">Chance</div>
      ${counter('luck', sheet.luck, sheet.stats.LUCK, 'Chance')}
      <small>Se recharge à chaque séance</small>
    </div>
    <div>
      <div class="red-label">Armure (PA)</div>
      <div class="red-armor">
        <label>Tête ${num('armor.head.sp', sheet.armor.head.sp, 'min="0" max="25"')}</label>
        <label>Corps ${num('armor.body.sp', sheet.armor.body.sp, 'min="0" max="25"')}</label>
      </div>
      ${txt('armor.body.name', sheet.armor.body.name, 'placeholder="Type d’armure" maxlength="60" aria-label="Type d’armure"')}
    </div>
  </section>`;
}

function statsView(sheet) {
  return `<section class="red-stats">${STATS.map(
    ([id, label]) => `<div class="red-stat">
      <button type="button" class="red-roll" data-roll-stat="${id}" title="Lancer ${label}">${id} <span aria-hidden="true">🎲</span></button>
      ${num(`stats.${id}`, sheet.stats[id], `min="0" max="12" aria-label="${label}"`)}
      <small>${label}</small>
    </div>`
  ).join('')}</section>`;
}

const showAll = {};
const trainedFilter = (sheet, player) => !showAll[player] && Object.values(sheet.skills).some(v => v > 0);

const skillName = (sheet, [id, label]) => (id === 'language' && sheet.lifepath?.language ? `Langue : ${esc(sheet.lifepath.language)}` : label);

const filterView = trainedOnly => `<div class="red-filter" role="group">
      <button type="button" data-skill-filter="trained" class="${trainedOnly ? 'is-on' : ''}">Entraînées</button>
      <button type="button" data-skill-filter="all" class="${trainedOnly ? '' : 'is-on'}">Toutes</button>
    </div>`;

function skillsView(sheet, player) {
  const trainedOnly = trainedFilter(sheet, player);
  const groups = SKILL_GROUPS.map(([group, skills]) => {
    const rows = skills.filter(([id]) => !trainedOnly || sheet.skills[id] > 0);
    if (!rows.length) return '';
    return `<div class="red-skill-group"><h4>${group}</h4>${rows
      .map(skill => {
        const [id, label, stat, x2] = skill;
        const level = sheet.skills[id];
        const name = skillName(sheet, skill);
        return `<div class="red-skill ${level ? 'trained' : ''}">
          <span>${name}${x2 ? ' <em>×2</em>' : ''} <small>${stat}</small></span>
          ${num(`skills.${id}`, level, `min="0" max="10" aria-label="Niveau ${label}"`)}
          <button type="button" class="red-roll" data-roll-skill="${id}" title="Lancer ${label}">${skillBase(sheet, skill)}</button>
        </div>`;
      })
      .join('')}</div>`;
  }).join('');
  return `${filterView(trainedOnly)}
    <section class="red-skills">${groups}</section>`;
}

/* ---------- Évolution (points d'amélioration) ---------- */

const PLAYERS = ['j1', 'j2'];
// Gain préparé par le MJ : points et destinataires (par fiche affichée).
const awardDraft = {};
const draftFor = player => (awardDraft[player] ||= { points: 30, all: false });
/** Autre joueur ayant déjà une fiche : on n'en crée pas une vide en donnant des points. */
const otherPlayers = player => PLAYERS.filter(p => p !== player && localStorage.getItem(sheetKey(p)));

function progressLabel(sheet, entry) {
  if (entry.kind === 'award') return `Gain de séance · <b>+${entry.pts}</b>`;
  const name = entry.kind === 'role' ? esc(ROLES.find(([r]) => r === entry.id)?.[1]) : skillName(sheet, SKILLS.find(([id]) => id === entry.id));
  return `${name} ${entry.to - 1} → ${entry.to} · <b>−${entry.pts}</b>`;
}

function buyButton(attrs, name, level, cost, ip) {
  if (cost === null) return `<span class="red-buy-max">max</span>`;
  const missing = cost - ip;
  return `<button type="button" class="red-buy" ${attrs} ${missing > 0 ? `disabled title="Il manque ${missing} points"` : ''} aria-label="${name} : passer à ${level + 1} pour ${cost} points">${cost}<small> pts</small></button>`;
}

const levelStep = level => `<span class="red-step">${level}${level < MAX_LEVEL ? ` <i aria-hidden="true">→</i> <b>${level + 1}</b>` : ''}</span>`;

function awardView(player) {
  const draft = draftFor(player);
  const others = otherPlayers(player);
  const all = draft.all && others.length > 0;
  return `<div class="red-award">
    <div class="red-label">Fin de séance</div>
    <div class="red-award-chips" role="group" aria-label="Points à donner">${AWARDS.map(
      ([pts]) => `<button type="button" data-award-points="${pts}" class="${pts === draft.points ? 'is-on' : ''}" aria-pressed="${pts === draft.points}">${pts}</button>`
    ).join('')}</div>
    <small>${AWARDS.find(([pts]) => pts === draft.points)[1]}</small>
    <div class="red-award-go">
      ${others.length ? `<label class="red-check"><input type="checkbox" data-award-all ${all ? 'checked' : ''}> Les deux joueurs</label>` : ''}
      <button type="button" class="red-cta" data-award>Donner ${draft.points} pts</button>
    </div>
  </div>`;
}

function progressView(sheet, player, mj) {
  const trainedOnly = trainedFilter(sheet, player);
  const role = ROLES.find(([r]) => r === sheet.role);
  const last = sheet.progress.at(-1);
  const groups = SKILL_GROUPS.map(([group, skills]) => {
    const rows = skills.filter(([id]) => !trainedOnly || sheet.skills[id] > 0);
    if (!rows.length) return '';
    return `<div class="red-skill-group"><h4>${group}</h4>${rows
      .map(skill => {
        const [id, , , x2] = skill;
        const level = sheet.skills[id];
        const name = skillName(sheet, skill);
        return `<div class="red-skill red-up trained">
          <span>${name}${x2 ? ' <em>×2</em>' : ''}</span>${levelStep(level)}${buyButton(`data-buy-skill="${id}"`, name, level, skillCost(sheet, id), sheet.ip)}
        </div>`;
      })
      .join('')}</div>`;
  }).join('');
  return `<section class="red-ip">
      <label class="red-ip-count">Points d’amélioration ${num('ip', sheet.ip, 'min="0"')}</label>
      ${mj ? awardView(player) : ''}
    </section>
    ${last ? `<div class="red-last" role="status"><span>${progressLabel(sheet, last)}</span><span class="red-last-ip">${sheet.ip} pts</span>${canUndo(sheet, { mj }) ? '<button type="button" class="text-button" data-undo-progress>Annuler</button>' : ''}</div>` : ''}
    <div class="red-up red-up-role">
      <span><small>${esc(sheet.role)}</small>${esc(role?.[1] || 'Capacité de rôle')}</span>${levelStep(sheet.roleRank)}${buyButton('data-buy-rank', 'Capacité de rôle', sheet.roleRank, roleCost(sheet), sheet.ip)}
    </div>
    ${filterView(trainedOnly)}
    <section class="red-skills">${groups}</section>
    ${sheet.progress.length > 1
      ? `<details class="red-history"><summary>Historique</summary><ul>${[...sheet.progress]
          .reverse()
          .map(p => `<li><time>${p.at ? new Date(p.at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) : ''}</time><span>${progressLabel(sheet, p)}</span></li>`)
          .join('')}</ul></details>`
      : ''}`;
}

function lifepathView(sheet) {
  const entries = sheet.lifepath?.entries || [];
  if (!entries.length) {
    return `<div class="red-empty"><p>Pas encore de parcours de vie.</p><button type="button" class="red-cta" data-go-tab="create">Créer avec l’assistant</button></div>`;
  }
  return `<dl class="red-life">${entries.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

function listView(sheet) {
  return `<section class="red-lists">
    <div>
      <h3>Armes</h3>
      <div class="red-table red-weapons">
        <div class="red-row head"><span>Arme</span><span>Type</span><span>Dégâts</span><span>CdT</span><span>Munitions</span><span>Notes</span><span></span></div>
        ${sheet.weapons
          .map(
            (w, i) => `<div class="red-row">
          ${w.kind === 'thrown'
            ? `<select data-path="weapons.${i}.grenade" aria-label="Type de grenade">${GRENADES.map(g => `<option value="${g.id}" ${g.id === w.grenade ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>`
            : txt(`weapons.${i}.name`, w.name, 'maxlength="60" aria-label="Arme"')}
          <select data-path="weapons.${i}.kind" aria-label="Type d’arme"><option value="">—</option>${WEAPON_KINDS.map(
            k => `<option value="${k.id}" ${k.id === w.kind ? 'selected' : ''}>${esc(k.label)}</option>`
          ).join('')}</select>
          ${w.kind === 'thrown'
            ? `<input value="${esc(w.damage || '—')}" readonly tabindex="-1" aria-label="Dégâts">
          <input value="1" readonly tabindex="-1" aria-label="Cadence de tir">
          ${num(`weapons.${i}.qty`, w.qty, 'min="0" max="20" aria-label="Nombre de grenades"')}`
            : `${txt(`weapons.${i}.damage`, w.damage, 'maxlength="20" placeholder="3d6" aria-label="Dégâts"')}
          ${txt(`weapons.${i}.rof`, w.rof, 'maxlength="6" placeholder="2" aria-label="Cadence de tir"')}
          ${txt(`weapons.${i}.ammo`, w.ammo, 'maxlength="20" aria-label="Munitions"')}`}
          ${txt(`weapons.${i}.notes`, w.notes, 'maxlength="200" aria-label="Notes"')}
          <button type="button" class="red-remove" data-remove="weapons" data-index="${i}" aria-label="Retirer l’arme">×</button>
        </div>`
          )
          .join('')}
      </div>
      <button type="button" class="text-button" data-add="weapons">+ Ajouter une arme</button>
      <button type="button" class="text-button" data-add-grenade>+ Grenade</button>
    </div>
    <div>
      <h3>Cyberware</h3>
      <div class="red-table red-cyber">
        <div class="red-row head"><span>Implant</span><span>Perte d’Hum.</span><span>Notes</span><span></span></div>
        ${sheet.cyberware
          .map(
            (c, i) => `<div class="red-row">
          ${txt(`cyberware.${i}.name`, c.name, 'maxlength="60" aria-label="Implant"')}
          ${num(`cyberware.${i}.humanityLoss`, c.humanityLoss, 'min="0" max="60" aria-label="Perte d’Humanité"')}
          ${txt(`cyberware.${i}.notes`, c.notes, 'maxlength="200" aria-label="Notes"')}
          <button type="button" class="red-remove" data-remove="cyberware" data-index="${i}" aria-label="Retirer l’implant">×</button>
        </div>`
          )
          .join('')}
      </div>
      <button type="button" class="text-button" data-add="cyberware">+ Ajouter un implant</button>
      <p class="hint">Pensez à retirer la perte d’Humanité de la jauge d’Humanité lors de la pose.</p>
    </div>
  </section>`;
}

// Sous-partie affichée de chaque fiche (par joueur).
const PARTS = [
  ['etat', 'État'],
  ['comp', 'Compétences'],
  ['evo', 'Évolution'],
  ['equip', 'Équipement'],
  ['life', 'Parcours'],
  ['notes', 'Notes'],
];
const openPart = {};

function sheetHtml(player, sheet, title, mj) {
  const part = openPart[player] || 'etat';
  const tabs = `<div class="red-parts" role="tablist">${PARTS.map(
    ([id, label]) => `<button type="button" role="tab" data-sheet-part="${id}" aria-selected="${id === part}" class="${id === part ? 'is-on' : ''}">${label}</button>`
  ).join('')}</div>`;
  const rollBox = `<div class="red-roll-result" data-roll-result role="status" aria-live="polite"></div>`;
  let body = '';
  if (part === 'etat') {
    body = `${vitals(sheet)}
    <h3>Caractéristiques <small>touchez pour lancer</small></h3>
    ${rollBox}${statsView(sheet)}`;
  } else if (part === 'comp') {
    body = `${rollBox}${skillsView(sheet, player)}`;
  } else if (part === 'evo') {
    body = progressView(sheet, player, mj);
  } else if (part === 'equip') {
    body = `${listView(sheet)}
    <section class="red-misc">
      <label>Eurodollars ${num('eurodollars', sheet.eurodollars, 'min="0"')}</label>
      <label class="wide">Équipement <textarea data-path="gear" rows="6" maxlength="5000">${esc(sheet.gear)}</textarea></label>
    </section>`;
  } else if (part === 'life') {
    body = lifepathView(sheet);
  } else {
    body = `<section class="red-misc">
      <label>Réputation ${num('reputation', sheet.reputation, 'min="0" max="10"')}</label>
      <label class="wide">Blessures critiques <textarea data-path="injuries" rows="2" maxlength="2000">${esc(sheet.injuries)}</textarea></label>
      <label class="wide">Notes <textarea data-path="notes" rows="6" maxlength="10000">${esc(sheet.notes)}</textarea></label>
    </section>
    ${sheet.portrait ? '<button type="button" class="text-button" data-portrait-remove>Retirer le portrait</button>' : ''}`;
  }
  return `${title ? `<div class="eyebrow">${esc(title)}</div>` : ''}${hero(sheet)}${tabs}${body}`;
}

/** Fiche RED d'un joueur, éditable. `mj` ajoute l'attribution des points d'amélioration. */
export function redSheetView(player, title = '', { mj = false } = {}) {
  return `<form class="red-sheet panel" data-red-sheet="${player}" data-title="${esc(title)}" ${mj ? 'data-mj' : ''} onsubmit="return false">${sheetHtml(
    player,
    loadSheet(player),
    title,
    mj
  )}</form>`;
}

/** Portrait carré de 240 px en JPEG (léger pour la synchro). */
async function shrinkImage(file, size = 240) {
  try {
    const bitmap = await createImageBitmap(file);
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    canvas.getContext('2d').drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch {
    return '';
  }
}

function setPath(obj, path, value) {
  const keys = path.split('.');
  let target = obj;
  for (const key of keys.slice(0, -1)) target = target[key];
  target[keys.at(-1)] = value;
}

/** Résumé pour le tableau de bord MJ. */
export function redSummary(player) {
  const sheet = loadSheet(player);
  const d = derived(sheet);
  return `${esc(sheet.role)} ${sheet.roleRank} · PV ${sheet.hp}/${d.maxHp} · Hum. ${sheet.humanity}/${d.maxHumanity}`;
}

/** Active toutes les fiches RED présentes dans la page ; renvoie une fonction d'arrêt. */
export function bindRedSheets(scope = document) {
  const forms = [...scope.querySelectorAll('[data-red-sheet]')];
  const stops = forms.map(bindOne);
  return () => stops.forEach(stop => stop());
}

/** Grenade à lancer de la fiche : nom et dégâts selon le type. */
const grenadeWeapon = (id, qty = 1) => {
  const g = grenadeById(id);
  return { name: `Grenade ${g.name.toLowerCase()}`, kind: 'thrown', grenade: g.id, damage: g.damage || '', rof: '1', qty: qty ?? 1, notes: g.note || g.effect || '' };
};

function bindOne(form) {
  const player = form.dataset.redSheet;
  const title = form.dataset.title;
  const mj = 'mj' in form.dataset;
  let lastRoll = '';

  const render = () => {
    // Conserve le champ en cours de saisie (et son contenu) à travers le rafraîchissement.
    const active = form.contains(document.activeElement) ? document.activeElement : null;
    const path = active?.dataset?.path;
    const typed = path && active.matches('input, textarea') ? active.value : null;
    form.innerHTML = sheetHtml(player, loadSheet(player), title, mj);
    if (lastRoll && form.querySelector('[data-roll-result]')) form.querySelector('[data-roll-result]').innerHTML = lastRoll;
    const again = path && form.querySelector(`[data-path="${path}"]`);
    if (again) {
      if (typed !== null) again.value = typed;
      again.focus({ preventScroll: true });
    }
  };
  const update = change => {
    const sheet = loadSheet(player);
    change(sheet);
    saveSheet(player, sheet);
    render();
  };

  form.addEventListener('change', async event => {
    if (event.target.matches('[data-portrait]')) {
      const file = event.target.files?.[0];
      if (!file) return;
      const portrait = await shrinkImage(file);
      if (portrait) update(sheet => (sheet.portrait = portrait));
      return;
    }
    if (event.target.matches('[data-award-all]')) {
      draftFor(player).all = event.target.checked;
      return;
    }
    const el = event.target.closest('[data-path]');
    if (!el) return;
    const value = el.type === 'number' ? Number(el.value) : el.value;
    update(sheet => {
      const before = sheet.stats.EMP;
      const hpBefore = maxHp(sheet.stats);
      setPath(sheet, el.dataset.path, value);
      // Les blessures subies sont conservées quand le maximum de PV change.
      sheet.hp += maxHp(sheet.stats) - hpBefore;
      // Nouvelle EMP de base : l'Humanité suit le nouveau maximum.
      if (el.dataset.path === 'stats.EMP') sheet.humanity += (sheet.stats.EMP - before) * 10;
      if (el.dataset.path === 'stats.LUCK') sheet.luck = sheet.stats.LUCK;
      // Grenade : le nom et les dégâts suivent le type choisi.
      const g = /^weapons\.(\d+)\.(grenade|kind)$/.exec(el.dataset.path);
      const w = g && sheet.weapons[Number(g[1])];
      if (w?.kind === 'thrown') Object.assign(w, grenadeWeapon(w.grenade, w.qty));
    });
  });

  form.addEventListener('click', event => {
    const partButton = event.target.closest('[data-sheet-part]');
    if (partButton) {
      openPart[player] = partButton.dataset.sheetPart;
      lastRoll = '';
      return render();
    }
    const filter = event.target.closest('[data-skill-filter]');
    if (filter) {
      showAll[player] = filter.dataset.skillFilter === 'all';
      return render();
    }
    const buy = event.target.closest('[data-buy-skill]');
    if (buy) return update(sheet => buySkill(sheet, buy.dataset.buySkill));
    if (event.target.closest('[data-buy-rank]')) return update(buyRank);
    if (event.target.closest('[data-undo-progress]')) return update(sheet => undoLast(sheet, { mj }));
    const points = event.target.closest('[data-award-points]');
    if (points) {
      draftFor(player).points = Number(points.dataset.awardPoints);
      return render();
    }
    if (event.target.closest('[data-award]')) {
      const draft = draftFor(player);
      for (const other of draft.all ? otherPlayers(player) : []) {
        const sheet = loadSheet(other);
        award(sheet, draft.points);
        saveSheet(other, sheet);
      }
      return update(sheet => award(sheet, draft.points));
    }
    const goTab = event.target.closest('[data-go-tab]');
    if (goTab) return window.dispatchEvent(new CustomEvent('fia:go', { detail: goTab.dataset.goTab }));
    if (event.target.closest('[data-portrait-remove]')) return update(sheet => (sheet.portrait = ''));
    const step = event.target.closest('[data-step]');
    if (step) return update(sheet => (sheet[step.dataset.step] += Number(step.dataset.delta)));
    const add = event.target.closest('[data-add]');
    if (add) {
      return update(sheet =>
        sheet[add.dataset.add].push(add.dataset.add === 'weapons' ? { name: 'Nouvelle arme' } : { name: 'Nouvel implant' })
      );
    }
    if (event.target.closest('[data-add-grenade]')) return update(sheet => sheet.weapons.push(grenadeWeapon('explosive', 1)));
    const remove = event.target.closest('[data-remove]');
    if (remove) return update(sheet => sheet[remove.dataset.remove].splice(Number(remove.dataset.index), 1));
    const roll = event.target.closest('[data-roll-stat], [data-roll-skill]');
    if (roll) {
      const sheet = loadSheet(player);
      let label;
      let base;
      if (roll.dataset.rollStat) {
        const stat = STATS.find(([id]) => id === roll.dataset.rollStat);
        label = stat[1];
        base = sheet.stats[stat[0]];
      } else {
        const skill = SKILL_GROUPS.flatMap(([, s]) => s).find(([id]) => id === roll.dataset.rollSkill);
        label = skill[1];
        base = skillBase(sheet, skill);
      }
      const r = rollCheck(base);
      const detail =
        r.critical === 'success'
          ? ` · <b class="crit-ok">10 ! +${r.extra}</b>`
          : r.critical === 'failure'
            ? ` · <b class="crit-ko">1 ! ${r.extra}</b>`
            : '';
      lastRoll = `<strong>${esc(label)}</strong> : ${base} + d10 (${r.first})${detail} = <span class="red-total">${r.total}</span>`;
      form.querySelector('[data-roll-result]').innerHTML = lastRoll;
    }
  });

  // Mise à jour en direct (autre appareil ou onglet).
  const onStorage = event => {
    if (!form.isConnected) return window.removeEventListener('storage', onStorage);
    if (event.key === sheetKey(player)) render();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

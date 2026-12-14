// Fiche de personnage Cyberpunk RED : affichage, édition, jets de dés.
// Chaque fiche est enregistrée sous fia-red-sheet-<joueur>, donc synchronisée avec la campagne :
// le MJ voit et peut corriger les fiches des joueurs en direct.
import './red-sheet.css';
import { WEAPON_KINDS } from './roll-model.js';
import { ROLES, SKILL_GROUPS, STATS, derived, maxHp, normalizeSheet, rollCheck, skillBase, woundState } from './red-rules.js';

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

function vitals(sheet) {
  const d = derived(sheet);
  const wound = woundState(sheet);
  const pct = Math.max(0, Math.min(100, (sheet.hp / d.maxHp) * 100));
  return `<section class="red-vitals">
    <div class="red-hp ${wound.level}">
      <div class="red-label">Points de vie</div>
      <div class="red-counter">
        <button type="button" data-step="hp" data-delta="-1" aria-label="Retirer 1 PV">−</button>
        <strong>${sheet.hp}<small> / ${d.maxHp}</small></strong>
        <button type="button" data-step="hp" data-delta="1" aria-label="Ajouter 1 PV">+</button>
      </div>
      <div class="red-bar"><span style="width:${pct}%"></span></div>
      <small>${esc(wound.label)} · seuil grave ${d.seriouslyWounded} · sauvegarde contre la mort ${d.deathSave}</small>
    </div>
    <div>
      <div class="red-label">Humanité</div>
      <div class="red-counter">
        <button type="button" data-step="humanity" data-delta="-1" aria-label="Retirer 1 point d’Humanité">−</button>
        <strong>${sheet.humanity}<small> / ${d.maxHumanity}</small></strong>
        <button type="button" data-step="humanity" data-delta="1" aria-label="Ajouter 1 point d’Humanité">+</button>
      </div>
      <small>EMP actuelle ${d.currentEmp} · cyberware −${d.cyberwareLoss}</small>
    </div>
    <div>
      <div class="red-label">Chance</div>
      <div class="red-counter">
        <button type="button" data-step="luck" data-delta="-1" aria-label="Dépenser 1 point de Chance">−</button>
        <strong>${sheet.luck}<small> / ${sheet.stats.LUCK}</small></strong>
        <button type="button" data-step="luck" data-delta="1" aria-label="Récupérer 1 point de Chance">+</button>
      </div>
      <small>Se recharge à chaque séance</small>
    </div>
    <div>
      <div class="red-label">Armure (PA)</div>
      <div class="red-armor">
        <label>Tête ${num('armor.head.sp', sheet.armor.head.sp, 'min="0" max="25"')}</label>
        <label>Corps ${num('armor.body.sp', sheet.armor.body.sp, 'min="0" max="25"')}</label>
      </div>
      <small>${txt('armor.body.name', sheet.armor.body.name, 'placeholder="Type d’armure" maxlength="60"')}</small>
    </div>
  </section>`;
}

function statsView(sheet) {
  return `<section class="red-stats">${STATS.map(
    ([id, label]) => `<div class="red-stat">
      <button type="button" class="red-roll" data-roll-stat="${id}" title="Lancer ${label}">${id}</button>
      ${num(`stats.${id}`, sheet.stats[id], `min="0" max="12" aria-label="${label}"`)}
      <small>${label}</small>
    </div>`
  ).join('')}</section>`;
}

function skillsView(sheet) {
  return `<section class="red-skills">${SKILL_GROUPS.map(
    ([group, skills]) => `<div class="red-skill-group"><h4>${group}</h4>${skills
      .map(skill => {
        const [id, label, stat, x2] = skill;
        const level = sheet.skills[id];
        return `<div class="red-skill ${level ? 'trained' : ''}">
          <span>${label}${x2 ? ' <em>×2</em>' : ''} <small>${stat}</small></span>
          ${num(`skills.${id}`, level, `min="0" max="10" aria-label="Niveau ${label}"`)}
          <button type="button" class="red-roll" data-roll-skill="${id}" title="Lancer ${label}">${skillBase(sheet, skill)}</button>
        </div>`;
      })
      .join('')}</div>`
  ).join('')}</section>`;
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
          ${txt(`weapons.${i}.name`, w.name, 'maxlength="60" aria-label="Arme"')}
          <select data-path="weapons.${i}.kind" aria-label="Type d’arme"><option value="">—</option>${WEAPON_KINDS.map(
            k => `<option value="${k.id}" ${k.id === w.kind ? 'selected' : ''}>${esc(k.label)}</option>`
          ).join('')}</select>
          ${txt(`weapons.${i}.damage`, w.damage, 'maxlength="20" placeholder="3d6" aria-label="Dégâts"')}
          ${txt(`weapons.${i}.rof`, w.rof, 'maxlength="6" placeholder="2" aria-label="Cadence de tir"')}
          ${txt(`weapons.${i}.ammo`, w.ammo, 'maxlength="20" aria-label="Munitions"')}
          ${txt(`weapons.${i}.notes`, w.notes, 'maxlength="200" aria-label="Notes"')}
          <button type="button" class="red-remove" data-remove="weapons" data-index="${i}" aria-label="Retirer l’arme">×</button>
        </div>`
          )
          .join('')}
      </div>
      <button type="button" class="text-button" data-add="weapons">+ Ajouter une arme</button>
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
  ['equip', 'Équipement'],
  ['notes', 'Notes'],
];
const openPart = {};

function sheetHtml(player, sheet, title) {
  const role = ROLES.find(([r]) => r === sheet.role);
  const part = openPart[player] || 'etat';
  const tabs = `<div class="red-parts" role="tablist">${PARTS.map(
    ([id, label]) => `<button type="button" role="tab" data-sheet-part="${id}" aria-selected="${id === part}" class="${id === part ? 'is-on' : ''}">${label}</button>`
  ).join('')}</div>`;
  const rollBox = `<div class="red-roll-result" data-roll-result role="status" aria-live="polite"></div>`;
  let body = '';
  if (part === 'etat') {
    body = `<div class="red-top">
      <div class="red-identity">
        <label>Pseudo ${txt('handle', sheet.handle, 'maxlength="60" placeholder="Nom de rue"')}</label>
        <label>Rôle <select data-path="role">${ROLES.map(
          ([r]) => `<option ${r === sheet.role ? 'selected' : ''}>${r}</option>`
        ).join('')}</select></label>
        <label>${esc(role?.[1] || 'Capacité')} (rang) ${num('roleRank', sheet.roleRank, 'min="1" max="10"')}</label>
      </div>
    </div>
    ${vitals(sheet)}
    <h3>Caractéristiques <small>touchez pour lancer 1d10</small></h3>
    ${statsView(sheet)}${rollBox}`;
  } else if (part === 'comp') {
    body = `<h3>Compétences <small>niveau · base · touchez pour lancer</small></h3>${rollBox}${skillsView(sheet)}`;
  } else if (part === 'equip') {
    body = `${listView(sheet)}
    <section class="red-misc">
      <label>Eurodollars ${num('eurodollars', sheet.eurodollars, 'min="0"')}</label>
      <label class="wide">Équipement <textarea data-path="gear" rows="4" maxlength="5000">${esc(sheet.gear)}</textarea></label>
    </section>`;
  } else {
    body = `<section class="red-misc">
      <label>Réputation ${num('reputation', sheet.reputation, 'min="0" max="10"')}</label>
      <label>Points d’amélioration (PA) ${num('ip', sheet.ip, 'min="0"')}</label>
      <label class="wide">Blessures critiques <textarea data-path="injuries" rows="2" maxlength="2000">${esc(sheet.injuries)}</textarea></label>
      <label class="wide">Notes <textarea data-path="notes" rows="6" maxlength="10000">${esc(sheet.notes)}</textarea></label>
    </section>`;
  }
  return `${title ? `<div class="eyebrow">${esc(title)}</div>` : ''}${tabs}${body}`;
}

/** Fiche RED d'un joueur, éditable. */
export function redSheetView(player, title = '') {
  return `<form class="red-sheet panel" data-red-sheet="${player}" data-title="${esc(title)}" onsubmit="return false">${sheetHtml(
    player,
    loadSheet(player),
    title
  )}</form>`;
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

function bindOne(form) {
  const player = form.dataset.redSheet;
  const title = form.dataset.title;
  let lastRoll = '';

  const render = () => {
    // Conserve le champ en cours de saisie (et son contenu) à travers le rafraîchissement.
    const active = form.contains(document.activeElement) ? document.activeElement : null;
    const path = active?.dataset?.path;
    const typed = path && active.matches('input, textarea') ? active.value : null;
    form.innerHTML = sheetHtml(player, loadSheet(player), title);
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

  form.addEventListener('change', event => {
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
    });
  });

  form.addEventListener('click', event => {
    const partButton = event.target.closest('[data-sheet-part]');
    if (partButton) {
      openPart[player] = partButton.dataset.sheetPart;
      lastRoll = '';
      return render();
    }
    const step = event.target.closest('[data-step]');
    if (step) return update(sheet => (sheet[step.dataset.step] += Number(step.dataset.delta)));
    const add = event.target.closest('[data-add]');
    if (add) {
      return update(sheet =>
        sheet[add.dataset.add].push(add.dataset.add === 'weapons' ? { name: 'Nouvelle arme' } : { name: 'Nouvel implant' })
      );
    }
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

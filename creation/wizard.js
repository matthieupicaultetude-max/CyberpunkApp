// Assistant de création de personnage : étapes guidées, dés intégrés, fiche remplie à la fin.
// Le brouillon est enregistré sous fia-creation-<joueur> (synchronisé : on peut reprendre sur un autre appareil).
import './wizard.css';
import { ROLES, SKILL_GROUPS, STATS, maxHp } from '../red-rules.js';
import { loadSheet, sheetKey } from '../red-sheet.js';
import { CULTURES, GENERAL_LIFEPATH, ROLE_LIFEPATH, tableVisible } from './lifepath.js';
import {
  METHODS, STEPS, buildSheet, d, draftProblems, labelOf, newDraft, normalizeDraft, optionsOf, packageLines, pickOf,
  resolveGear, rollAllLife, rollAllRoleLife, rollCount, rollCulture, rollEach, rollTable, skillMin, skillProblems,
  skillTotal, startCompleteStats, startSkills, statProblems, statTotal, statsFromColumns, statsFromRow, allowedSkills,
  SKILL_MAX, STAT_MAX, STAT_MIN,
} from './model.js';
import { BASIC_SKILLS, CYBERWARE_PACKAGES, SKILL_POINTS, STAT_POINTS, START_ARMOR, START_CASH, COMPLETE_CASH, COMPLETE_FASHION } from './packages.js';
import { STAT_ORDER } from './stat-templates.js';

export const draftKey = player => `fia-creation-${player}`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function loadDraft(player) {
  try {
    return normalizeDraft(JSON.parse(localStorage.getItem(draftKey(player)) || 'null'));
  } catch {
    return newDraft();
  }
}
const saveDraft = (player, draft) => localStorage.setItem(draftKey(player), JSON.stringify(draft));

const SKILL_BY_ID = Object.fromEntries(SKILL_GROUPS.flatMap(([, list]) => list).map(s => [s[0], s]));
const STAT_LABEL = Object.fromEntries(STATS);
const BASIC = new Set(BASIC_SKILLS);

// Dernier jet affiché (clé de la ligne → valeur du dé), pour l'animation.
const flash = {};
const dieChip = (key, die = 10) => {
  const f = flash[key];
  return f ? `<span class="cw-die rolling" title="d${f.die ?? die}">${f.roll}</span>` : '';
};
const rollBtn = (attrs, label = 'Lancer') => `<button type="button" class="cw-roll" ${attrs} aria-label="${label}">🎲</button>`;

/* ---------- Étapes ---------- */

function stepMethod(draft) {
  return `<h2>Comment créer votre personnage ?</h2>
  <div class="cw-cards">${METHODS.map(
    ([id, label, text]) => `<button type="button" class="cw-card ${draft.method === id ? 'is-on' : ''}" data-cw-method="${id}">
      <strong>${label}</strong><span>${text}</span></button>`
  ).join('')}</div>`;
}

function stepRole(draft) {
  return `<h2>Qui êtes-vous ?</h2>
  <label class="cw-field">Pseudo <input data-cw-field="handle" value="${esc(draft.handle)}" maxlength="60" placeholder="Nom de rue"></label>
  <div class="cw-head"><h3>Rôle</h3>${rollBtn('data-cw-roll="role"', 'Rôle au hasard')}${dieChip('role')}</div>
  <div class="cw-roles">${ROLES.map(
    ([role, ability], i) => `<button type="button" class="cw-role ${draft.role === role ? 'is-on' : ''}" data-cw-role="${role}">
      <small>${i + 1}</small><strong>${role}</strong><span>${esc(ability)}</span></button>`
  ).join('')}</div>`;
}

const optionList = (options, value, numbered = true) =>
  `<option value="">—</option>${options
    .map((o, i) => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${numbered ? `${i + 1}. ` : ''}${esc(o)}</option>`)
    .join('')}`;

function tableRow(scope, table, value) {
  const attrs = `data-cw-scope="${scope}" data-id="${table.id}"`;
  return `<div class="cw-row ${value ? 'is-set' : ''}">
    <span class="cw-lbl">${esc(table.label)}${table.choice ? '' : ` <small>d${table.die}</small>`}</span>
    <select ${attrs} data-cw-select aria-label="${esc(table.label)}">${optionList(table.options, value, !table.choice)}</select>
    ${rollBtn(`data-cw-rolltable ${attrs}`, `Lancer ${table.label}`)}${dieChip(`${scope}:${table.id}`, table.die)}
  </div>`;
}

function countBlock(table, list) {
  const items = Array.isArray(list) ? list : [];
  const key = `life:${table.id}`;
  return `<div class="cw-count">
    <div class="cw-row is-set">
      <span class="cw-lbl">${esc(table.label)} <small>1d10 − 7</small></span>
      <div class="cw-stepper">
        <button type="button" data-cw-count="${table.id}" data-delta="-1" aria-label="Un de moins">−</button>
        <b>${items.length}</b>
        <button type="button" data-cw-count="${table.id}" data-delta="1" aria-label="Un de plus">+</button>
      </div>
      ${rollBtn(`data-cw-rollcount="${table.id}"`, `Lancer ${table.label}`)}${dieChip(key)}
    </div>
    ${items
      .map(
        (item, i) => `<div class="cw-sub"><div class="cw-subhead"># ${i + 1} ${rollBtn(`data-cw-rolleach="${table.id}" data-index="${i}"`, 'Tout lancer')}</div>${table.each
          .map(sub => {
            const k = `each:${table.id}:${i}:${sub.id}`;
            return `<div class="cw-row ${item?.[sub.id] ? 'is-set' : ''}">
              <span class="cw-lbl">${esc(sub.label)}</span>
              <select data-cw-each="${table.id}" data-index="${i}" data-sub="${sub.id}" aria-label="${esc(sub.label)}">${optionList(sub.options, item?.[sub.id])}</select>
              ${rollBtn(`data-cw-rollsub="${table.id}" data-index="${i}" data-sub="${sub.id}"`, `Lancer ${sub.label}`)}${dieChip(k)}
            </div>`;
          })
          .join('')}</div>`
      )
      .join('')}
  </div>`;
}

function stepLife(draft) {
  const langs = CULTURES.find(([c]) => c === draft.culture)?.[1] || [];
  return `<div class="cw-head"><h2>Parcours de vie</h2><button type="button" class="cw-all" data-cw-rollall="life">🎲 Tout lancer</button></div>
  <p class="cw-hint">Lancez chaque ligne ou choisissez. « Tout lancer » ne remplit que les cases vides.</p>
  <section class="cw-sec"><h3>Origine</h3>
    <div class="cw-row ${draft.culture ? 'is-set' : ''}">
      <span class="cw-lbl">Région culturelle <small>d10</small></span>
      <select data-cw-field="culture" aria-label="Région culturelle">${optionList(CULTURES.map(c => c[0]), draft.culture)}</select>
      ${rollBtn('data-cw-roll="culture"', 'Lancer la région')}${dieChip('culture')}
    </div>
    <div class="cw-row ${draft.language ? 'is-set' : ''}">
      <span class="cw-lbl">Langue natale <small>niveau 4</small></span>
      <select data-cw-field="language" aria-label="Langue natale" ${langs.length ? '' : 'disabled'}>${optionList(langs, draft.language, false)}</select>
      <span class="cw-roll-spacer"></span>
    </div>
  </section>
  ${GENERAL_LIFEPATH.map(
    sec => `<section class="cw-sec"><h3>${esc(sec.section)}</h3>${sec.tables
      .map(t => (t.count ? countBlock(t, draft.life[t.id]) : tableRow('life', t, draft.life[t.id])))
      .join('')}</section>`
  ).join('')}`;
}

function stepRoleLife(draft) {
  const tables = (ROLE_LIFEPATH[draft.role] || []).filter(t => tableVisible(t, draft.rolelife));
  return `<div class="cw-head"><h2>Parcours de ${esc(draft.role)}</h2><button type="button" class="cw-all" data-cw-rollall="rolelife">🎲 Tout lancer</button></div>
  <section class="cw-sec">${tables.map(t => tableRow('rolelife', t, draft.rolelife[t.id])).join('')}</section>`;
}

function derivedLine(stats) {
  if (!stats || STAT_ORDER.some(id => !Number.isFinite(Number(stats[id])))) return '';
  return `<div class="cw-derived">
    <span><b>${maxHp(stats)}</b> PV</span>
    <span><b>${Math.ceil(maxHp(stats) / 2)}</b> seuil grave</span>
    <span><b>${stats.EMP * 10}</b> Humanité</span>
    <span><b>${stats.LUCK}</b> Chance</span>
  </div>`;
}

function stepStats(draft) {
  const s = draft.stats || {};
  const m = draft.method;
  let intro = '';
  if (m === 'streetrat') {
    intro = `<div class="cw-bigroll">
      <button type="button" class="cw-all" data-cw-statrow>🎲 ${draft.statRoll ? 'Relancer' : 'Lancer'} 1d10</button>
      ${flash.statrow ? `<span class="cw-die big rolling">${flash.statrow.roll}</span>` : draft.statRoll ? `<span class="cw-die big">${draft.statRoll}</span>` : ''}
      <small>${draft.statRoll ? `Ligne ${draft.statRoll} du tableau ${esc(draft.role)}` : 'Un seul jet donne toute la ligne du tableau de votre rôle.'}</small>
    </div>`;
  } else if (m === 'edgerunner') {
    intro = `<div class="cw-bigroll"><button type="button" class="cw-all" data-cw-statall>🎲 Tout lancer</button>
      <small>Un d10 par caractéristique, dans le tableau de votre rôle.</small></div>`;
  } else {
    const left = STAT_POINTS - statTotal(s);
    intro = `<div class="cw-points ${left === 0 ? 'ok' : left < 0 ? 'ko' : ''}"><b>${left}</b> point${Math.abs(left) > 1 ? 's' : ''} à répartir · de ${STAT_MIN} à ${STAT_MAX}</div>`;
  }
  const tiles = STAT_ORDER.map(id => {
    const v = s[id];
    const ctrl =
      m === 'complete'
        ? `<div class="cw-stepper"><button type="button" data-cw-stat="${id}" data-delta="-1" aria-label="${STAT_LABEL[id]} −1">−</button><button type="button" data-cw-stat="${id}" data-delta="1" aria-label="${STAT_LABEL[id]} +1">+</button></div>`
        : m === 'edgerunner'
          ? `${rollBtn(`data-cw-statroll="${id}"`, `Lancer ${STAT_LABEL[id]}`)}${dieChip('stat:' + id)}`
          : '';
    return `<div class="cw-stat ${Number.isFinite(Number(v)) ? '' : 'empty'}"><b>${id}</b><strong>${Number.isFinite(Number(v)) ? v : '—'}</strong><small>${STAT_LABEL[id]}</small>${ctrl}</div>`;
  }).join('');
  return `<h2>Caractéristiques</h2>${intro}<div class="cw-stats">${tiles}</div>${derivedLine(draft.stats)}`;
}

function skillRow(draft, id, editable) {
  const skill = SKILL_BY_ID[id];
  const lvl = Number(draft.skills[id]) || 0;
  const min = skillMin(draft.method, id);
  return `<div class="cw-skill ${lvl ? 'on' : ''}">
    <span>${esc(skill[1])}${skill[3] ? ' <em>×2</em>' : ''} <small>${skill[2]}</small></span>
    ${
      editable
        ? `<div class="cw-stepper"><button type="button" data-cw-skill="${id}" data-delta="-1" ${lvl <= min ? 'disabled' : ''} aria-label="${esc(skill[1])} −1">−</button><b>${lvl}</b><button type="button" data-cw-skill="${id}" data-delta="1" ${lvl >= SKILL_MAX ? 'disabled' : ''} aria-label="${esc(skill[1])} +1">+</button></div>`
        : `<b class="cw-lvl">${lvl}</b>`
    }
  </div>`;
}

function stepSkills(draft) {
  const editable = draft.method !== 'streetrat';
  const allowed = allowedSkills(draft.method, draft.role);
  const shown = new Set(draft.method === 'complete' ? allowed.filter(id => BASIC.has(id) || draft.skills[id] > 0) : allowed);
  const left = SKILL_POINTS - skillTotal(draft.skills);
  const addable = draft.method === 'complete' ? allowed.filter(id => !shown.has(id)) : [];
  const groups = SKILL_GROUPS.map(([group, list]) => {
    const rows = list.filter(s => shown.has(s[0]));
    return rows.length ? `<div class="cw-skgroup"><h4>${group}</h4>${rows.map(s => skillRow(draft, s[0], editable)).join('')}</div>` : '';
  }).join('');
  return `<div class="cw-head"><h2>Compétences</h2>${editable ? `<button type="button" class="cw-link" data-cw-skillreset>Modèle du rôle</button>` : ''}</div>
  ${editable ? `<div class="cw-points ${left === 0 ? 'ok' : left < 0 ? 'ko' : ''}"><b>${left}</b> point${Math.abs(left) > 1 ? 's' : ''} à répartir · max ${SKILL_MAX} · <em>×2</em> coûte double</div>` : '<p class="cw-hint">Modèle Streetrat : les compétences de votre rôle sont fournies.</p>'}
  <div class="cw-skill lang on"><span>Langue : ${esc(draft.language || 'natale')} <small>INT</small></span><b class="cw-lvl">4</b></div>
  <div class="cw-skills">${groups}</div>
  ${addable.length ? `<label class="cw-field">Ajouter une compétence <select data-cw-addskill><option value="">—</option>${addable.map(id => `<option value="${id}">${esc(SKILL_BY_ID[id][1])}</option>`).join('')}</select></label>` : ''}`;
}

const GEAR_TITLES = { weapons: 'Armes', outfit: 'Équipement', cyber: 'Cyberware' };

function stepGear(draft) {
  if (draft.method === 'complete') {
    return `<h2>Équipement</h2><div class="cw-cash"><strong>${COMPLETE_CASH} eb</strong><span>armes, armure, équipement et cyberware</span></div>
    <div class="cw-cash"><strong>${COMPLETE_FASHION} eb</strong><span>mode et vêtements</span></div>
    <p class="cw-hint">À dépenser avec le MJ (Night Market). Ajoutez ensuite vos achats dans la fiche.</p>`;
  }
  const cyber = CYBERWARE_PACKAGES[draft.role];
  return `<h2>Équipement de ${esc(draft.role)}</h2>
  ${packageLines(draft.role)
    .map(
      ([group, entries]) => `<section class="cw-sec"><h3>${GEAR_TITLES[group]}${group === 'cyber' ? ` <small>Humanité −${cyber.loss} · EMP −${Math.ceil(cyber.loss / 10)}</small>` : ''}</h3>
      ${group === 'weapons' ? `<div class="cw-item">${START_ARMOR.name} · tête et corps <b>PA ${START_ARMOR.sp}</b></div>` : ''}
      ${entries
        .map((entry, i) => {
          const opts = optionsOf(entry);
          if (opts.length === 1) return `<div class="cw-item">${esc(labelOf(entry))}</div>`;
          const pick = pickOf(draft, group, i);
          return `<div class="cw-item cw-choice" role="group">${opts
            .map((o, j) => `<button type="button" data-cw-pick="${group}.${i}" data-opt="${j}" class="${pick === j ? 'is-on' : ''}" aria-pressed="${pick === j}">${esc(labelOf(o))}</button>`)
            .join('<span>ou</span>')}</div>`;
        })
        .join('')}</section>`
    )
    .join('')}
  <div class="cw-cash"><strong>${START_CASH} eb</strong><span>en poche</span></div>`;
}

function stepDone(draft, player, confirmReplace) {
  const problems = draftProblems(draft);
  const stats = draft.stats || {};
  const gear = resolveGear(draft);
  const ok = !problems.length;
  const hp = ok ? maxHp(stats) : '—';
  const hum = ok ? stats.EMP * 10 - gear.loss : '—';
  const existing = loadSheet(player);
  return `<h2>Votre personnage</h2>
  <div class="cw-summary">
    <div class="cw-id"><strong>${esc(draft.handle || 'Sans pseudo')}</strong><span>${esc(draft.role || '—')} · rang 4${draft.culture ? ` · ${esc(draft.culture)}` : ''}</span></div>
    <div class="cw-mini">${STAT_ORDER.map(id => `<span><small>${id}</small>${stats[id] ?? '—'}</span>`).join('')}</div>
    <div class="cw-derived"><span><b>${hp}</b> PV</span><span><b>${hum}</b> Humanité</span><span><b>${gear.cash}</b> eb</span><span><b>${gear.weapons.length}</b> arme${gear.weapons.length > 1 ? 's' : ''}</span></div>
  </div>
  ${problems.length ? `<ul class="cw-problems">${problems.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
  <button type="button" class="cw-create ${confirmReplace ? 'warn' : ''}" data-cw-create ${ok ? '' : 'disabled'}>${
    confirmReplace ? `Remplacer la fiche de ${esc(existing.handle || 'l’ancien personnage')} ?` : 'Créer ma fiche'
  }</button>
  <button type="button" class="cw-link" data-cw-reset>Recommencer à zéro</button>`;
}

/* ---------- Vue ---------- */

function stepIssue(draft) {
  const id = STEPS[draft.step][0];
  if (id === 'role' && !draft.role) return 'Choisissez un rôle.';
  if (id === 'stats') return statProblems(draft)[0] || '';
  if (id === 'skills') return skillProblems(draft)[0] || '';
  return '';
}

function wizardHtml(player, draft, ui) {
  const step = STEPS[draft.step][0];
  const body =
    step === 'method' ? stepMethod(draft)
    : step === 'role' ? stepRole(draft)
    : step === 'life' ? stepLife(draft)
    : step === 'rolelife' ? stepRoleLife(draft)
    : step === 'stats' ? stepStats(draft)
    : step === 'skills' ? stepSkills(draft)
    : step === 'gear' ? stepGear(draft)
    : stepDone(draft, player, ui.confirmReplace);
  const issue = stepIssue(draft);
  const blocked = step === 'role' && !draft.role;
  const last = draft.step === STEPS.length - 1;
  return `<div class="cw-steps" role="tablist">${STEPS.map(
    ([id, label], i) => `<button type="button" role="tab" data-cw-step="${i}" aria-selected="${i === draft.step}" class="${i === draft.step ? 'is-on' : i < draft.step ? 'done' : ''}" ${!draft.role && i > 1 ? 'disabled' : ''}><i>${i + 1}</i><span>${label}</span></button>`
  ).join('')}</div>
  <div class="cw-body">${body}</div>
  <div class="cw-foot">
    <button type="button" data-cw-go="-1" ${draft.step === 0 ? 'disabled' : ''}>← Retour</button>
    <span class="cw-issue">${esc(issue)}</span>
    ${last ? '' : `<button type="button" class="primary" data-cw-go="1" ${blocked ? 'disabled' : ''}>Suivant →</button>`}
  </div>`;
}

/** Onglet « Création » d'un joueur. */
export function creationView(player) {
  return `<div class="cw panel" data-creation="${player}">${wizardHtml(player, prepare(loadDraft(player)), {})}</div>`;
}

/** Complète le brouillon quand une étape en a besoin (valeurs de départ). */
function prepare(draft) {
  const step = STEPS[draft.step][0];
  if (step === 'stats' && draft.method === 'complete' && !draft.stats) draft.stats = startCompleteStats();
  if ((step === 'skills' || step === 'done') && draft.role && !draft.skills) draft.skills = startSkills(draft.role);
  return draft;
}

export function bindCreation(scope = document, { done } = {}) {
  const root = scope.querySelector('[data-creation]');
  if (!root) return () => {};
  const player = root.dataset.creation;
  const ui = { confirmReplace: false };

  const render = () => {
    root.innerHTML = wizardHtml(player, prepare(loadDraft(player)), ui);
    for (const key of Object.keys(flash)) delete flash[key];
  };
  const update = (change, { keepFlash } = {}) => {
    const draft = loadDraft(player);
    change(draft);
    saveDraft(player, prepare(draft));
    if (!keepFlash) for (const key of Object.keys(flash)) delete flash[key];
    root.innerHTML = wizardHtml(player, loadDraft(player), ui);
    for (const key of Object.keys(flash)) delete flash[key];
  };
  const rolled = (key, roll, die = 10) => (flash[key] = { roll, die });
  const resetFrom = (draft, what) => {
    if (what === 'role') {
      draft.rolelife = {};
      draft.picks = {};
    }
    draft.stats = null;
    draft.statRoll = null;
    draft.skills = null;
  };

  root.addEventListener('input', event => {
    if (event.target.matches('[data-cw-field="handle"]')) {
      const draft = loadDraft(player);
      draft.handle = event.target.value.slice(0, 60);
      saveDraft(player, draft);
    }
  });

  root.addEventListener('change', event => {
    const el = event.target;
    if (el.matches('[data-cw-field="culture"], [data-cw-field="language"]')) {
      return update(draft => {
        draft[el.dataset.cwField] = el.value;
        if (el.dataset.cwField === 'culture') draft.language = '';
      });
    }
    if (el.matches('[data-cw-select]')) return update(draft => (draft[el.dataset.cwScope][el.dataset.id] = el.value));
    if (el.matches('[data-cw-each]')) {
      return update(draft => {
        const list = draft.life[el.dataset.cwEach];
        if (Array.isArray(list) && list[el.dataset.index]) list[el.dataset.index][el.dataset.sub] = el.value;
      });
    }
    if (el.matches('[data-cw-addskill]') && el.value) return update(draft => (draft.skills[el.value] = Math.max(1, draft.skills[el.value] || 0)));
  });

  root.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b || b.disabled) return;
    const ds = b.dataset;
    if (!('cwCreate' in ds)) ui.confirmReplace = false;

    if (ds.cwGo || ds.cwStep) {
      update(draft => {
        draft.step = Math.max(0, Math.min(STEPS.length - 1, ds.cwStep !== undefined ? Number(ds.cwStep) : draft.step + Number(ds.cwGo)));
      });
      return window.scrollTo(0, 0);
    }
    if (ds.cwMethod) {
      return update(draft => {
        if (draft.method !== ds.cwMethod) resetFrom(draft, 'method');
        draft.method = ds.cwMethod;
      });
    }
    if (ds.cwRole) {
      return update(draft => {
        if (draft.role !== ds.cwRole) resetFrom(draft, 'role');
        draft.role = ds.cwRole;
      });
    }
    if (ds.cwRoll === 'role') {
      return update(draft => {
        const roll = d(10);
        rolled('role', roll);
        if (draft.role !== ROLES[roll - 1][0]) resetFrom(draft, 'role');
        draft.role = ROLES[roll - 1][0];
      }, { keepFlash: true });
    }
    if (ds.cwRoll === 'culture') {
      return update(draft => {
        const r = rollCulture();
        rolled('culture', r.roll);
        draft.culture = r.culture;
        const langs = CULTURES[r.roll - 1][1];
        draft.language = langs[Math.floor(Math.random() * langs.length)];
      }, { keepFlash: true });
    }
    if ('cwRolltable' in ds) {
      return update(draft => {
        const tables = ds.cwScope === 'life' ? GENERAL_LIFEPATH.flatMap(s => s.tables) : ROLE_LIFEPATH[draft.role] || [];
        const table = tables.find(t => t.id === ds.id);
        const r = rollTable(table);
        if (r.roll) rolled(`${ds.cwScope}:${table.id}`, r.roll, table.die);
        draft[ds.cwScope][table.id] = r.value;
      }, { keepFlash: true });
    }
    const countTable = id => GENERAL_LIFEPATH.flatMap(s => s.tables).find(t => t.id === id);
    if (ds.cwRollcount) {
      return update(draft => {
        const r = rollCount(countTable(ds.cwRollcount));
        rolled(`life:${ds.cwRollcount}`, r.roll);
        draft.life[ds.cwRollcount] = r.value;
      }, { keepFlash: true });
    }
    if (ds.cwCount) {
      return update(draft => {
        const list = Array.isArray(draft.life[ds.cwCount]) ? draft.life[ds.cwCount] : [];
        if (Number(ds.delta) > 0 && list.length < 3) list.push(rollEach(countTable(ds.cwCount)));
        if (Number(ds.delta) < 0) list.pop();
        draft.life[ds.cwCount] = list;
      });
    }
    if (ds.cwRolleach) {
      return update(draft => {
        const list = draft.life[ds.cwRolleach];
        if (Array.isArray(list)) list[ds.index] = rollEach(countTable(ds.cwRolleach));
      });
    }
    if (ds.cwRollsub) {
      return update(draft => {
        const sub = countTable(ds.cwRollsub).each.find(s => s.id === ds.sub);
        const r = rollTable(sub);
        rolled(`each:${ds.cwRollsub}:${ds.index}:${ds.sub}`, r.roll, sub.die);
        const list = draft.life[ds.cwRollsub];
        if (Array.isArray(list) && list[ds.index]) list[ds.index][ds.sub] = r.value;
      }, { keepFlash: true });
    }
    if (ds.cwRollall === 'life') return update(draft => rollAllLife(draft));
    if (ds.cwRollall === 'rolelife') return update(draft => rollAllRoleLife(draft));
    if ('cwStatrow' in ds) {
      return update(draft => {
        draft.statRoll = d(10);
        rolled('statrow', draft.statRoll);
        draft.stats = statsFromRow(draft.role, draft.statRoll);
      }, { keepFlash: true });
    }
    if ('cwStatall' in ds) {
      return update(draft => {
        const rolls = STAT_ORDER.map(() => d(10));
        draft.stats = statsFromColumns(draft.role, rolls);
        STAT_ORDER.forEach((id, i) => rolled('stat:' + id, rolls[i]));
      }, { keepFlash: true });
    }
    if (ds.cwStatroll) {
      return update(draft => {
        const i = STAT_ORDER.indexOf(ds.cwStatroll);
        const roll = d(10);
        rolled('stat:' + ds.cwStatroll, roll);
        draft.stats = { ...(draft.stats || {}), [ds.cwStatroll]: statsFromRow(draft.role, roll)[STAT_ORDER[i]] };
      }, { keepFlash: true });
    }
    if (ds.cwStat) {
      return update(draft => {
        const v = (draft.stats[ds.cwStat] || 0) + Number(ds.delta);
        if (v >= STAT_MIN && v <= STAT_MAX) draft.stats[ds.cwStat] = v;
      });
    }
    if (ds.cwSkill) {
      return update(draft => {
        const v = (Number(draft.skills[ds.cwSkill]) || 0) + Number(ds.delta);
        if (v >= skillMin(draft.method, ds.cwSkill) && v <= SKILL_MAX) draft.skills[ds.cwSkill] = v;
      });
    }
    if ('cwSkillreset' in ds) return update(draft => (draft.skills = startSkills(draft.role)));
    if (ds.cwPick) return update(draft => (draft.picks[ds.cwPick] = Number(ds.opt)));
    if ('cwReset' in ds) {
      if (!b.classList.contains('warn')) {
        b.classList.add('warn');
        b.textContent = 'Tout effacer ? Touchez encore';
        return;
      }
      return update(draft => Object.assign(draft, newDraft()));
    }
    if ('cwCreate' in ds) {
      const draft = loadDraft(player);
      const existing = localStorage.getItem(sheetKey(player));
      const previous = loadSheet(player);
      if (existing && previous.handle && !ui.confirmReplace) {
        ui.confirmReplace = true;
        return render();
      }
      ui.confirmReplace = false;
      localStorage.setItem(sheetKey(player), JSON.stringify(buildSheet(draft, previous)));
      return done?.();
    }
  });

  const onStorage = event => {
    if (!root.isConnected) return window.removeEventListener('storage', onStorage);
    if (event.key === draftKey(player)) render();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

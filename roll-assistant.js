// Assistant de jet : le joueur choisit une action, l'app pré-remplit caractéristique + compétence
// et les malus de la fiche, propose les bonus usuels, puis lance le dé et les dégâts.
// Chaque jet est ajouté au journal partagé (fia-roll-log-v1), visible en direct par le MJ.
import './roll-assistant.css';
import { SKILL_GROUPS, STATS, skillBase } from './red-rules.js';
import { loadSheet, sheetKey } from './red-sheet.js';
import {
  DIFFICULTIES,
  WEAPON_KINDS,
  buildCheck,
  formula,
  rangeBands,
  rangeDv,
  resolveCheck,
  rollDamage,
  weaponKind,
} from './roll-model.js';

export const LOG_KEY = 'fia-roll-log-v1';
const LOG_SIZE = 40;
const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------------------------------------------------------------- journal partagé

export function readLog() {
  try {
    const list = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function addLog(entry) {
  const list = [{ ...entry, at: Date.now() }, ...readLog()].slice(0, LOG_SIZE);
  localStorage.setItem(LOG_KEY, JSON.stringify(list));
}

function logItems(list) {
  if (!list.length) return '<p class="hint">Aucun jet pour le moment.</p>';
  return `<ol class="roll-log">${list
    .map(e => {
      const time = new Date(e.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      const cls = e.outcome === 'réussite' ? 'ok' : e.outcome === 'échec' ? 'ko' : '';
      return `<li class="${cls}"><span class="roll-log-meta">${time} · ${esc(e.who)}</span>
        <strong>${esc(e.label)}</strong> <span>${esc(e.detail)}</span>${e.outcome ? ` <b>${esc(e.outcome)}</b>` : ''}</li>`;
    })
    .join('')}</ol>`;
}

/** Journal complet, pour l'onglet MJ. */
export function rollLogView() {
  return `<section class="panel roll-log-panel" data-roll-log>
    <div class="panel-title"><h3>Journal des jets</h3><button type="button" class="text-button" data-clear-log>Vider le journal</button></div>
    <div data-roll-log-list>${logItems(readLog())}</div>
  </section>`;
}

export function bindRollLog(scope = document) {
  const root = scope.querySelector('[data-roll-log]');
  if (!root) return;
  root.querySelector('[data-clear-log]').onclick = () => {
    localStorage.setItem(LOG_KEY, '[]');
    root.querySelector('[data-roll-log-list]').innerHTML = logItems([]);
  };
  const onStorage = event => {
    if (!root.isConnected) return window.removeEventListener('storage', onStorage);
    if (event.key === LOG_KEY) root.querySelector('[data-roll-log-list]').innerHTML = logItems(readLog());
  };
  window.addEventListener('storage', onStorage);
}

// ---------------------------------------------------------------- assistant

const state = {
  action: 'skill:athletics',
  mode: 'single',
  band: 1,
  target: 'dv',
  dv: 13,
  opposed: 15,
  deathPenalty: 0,
  aimed: false,
  complementary: false,
  extraTime: false,
  situational: 0,
  luck: 0,
  result: null,
  damage: null,
};

function parseAction(value) {
  const [type, id] = value.split(':');
  if (type === 'attack') return { type, weapon: id === 'brawl' ? -1 : Number(id), kind: id === 'brawl' ? 'brawl' : undefined };
  return { type, id };
}

function actionOptions(sheet) {
  const opt = (value, label) => `<option value="${value}" ${state.action === value ? 'selected' : ''}>${esc(label)}</option>`;
  const weapons = sheet.weapons.map((w, i) => opt(`attack:${i}`, `Attaquer — ${w.name || 'arme ' + (i + 1)}`)).join('');
  return `<optgroup label="Combat">
      ${opt('initiative:', `Initiative (RÉF ${sheet.stats.REF})`)}
      ${weapons}
      ${opt('attack:brawl', 'Attaquer à mains nues')}
      ${opt('evade:', 'Esquiver une attaque')}
    </optgroup>
    <optgroup label="Survie et soins">
      ${opt('deathsave:', 'Sauvegarde contre la mort')}
      ${opt('stabilize:', 'Stabiliser un blessé')}
    </optgroup>
    <optgroup label="Social et rôle">
      ${opt('facedown:', 'Face-à-face (SF + Réputation)')}
      ${opt('role:', `Capacité de rôle (${sheet.role} ${sheet.roleRank})`)}
    </optgroup>
    ${SKILL_GROUPS.map(
      ([group, skills]) => `<optgroup label="Compétences — ${group}">${skills
        .map(skill => opt(`skill:${skill[0]}`, `${skill[1]} (base ${skillBase(sheet, skill)})`))
        .join('')}</optgroup>`
    ).join('')}
    <optgroup label="Caractéristique seule">${STATS.map(([id, label]) => opt(`stat:${id}`, `${label} (${sheet.stats[id]})`)).join('')}</optgroup>`;
}

function currentCheck(sheet) {
  const action = parseAction(state.action);
  if (action.type === 'attack' && action.weapon >= sheet.weapons.length) state.action = 'skill:athletics';
  return buildCheck(sheet, { ...parseAction(state.action), mode: state.mode }, state);
}

const isRanged = check => check.type === 'attack' && !!check.kind?.ranged;

/** Garde un type de cible cohérent avec l'action (portée pour une arme à distance). */
function syncTarget(check) {
  const ranged = isRanged(check);
  if (ranged && !['range', 'opposed'].includes(state.target)) state.target = 'range';
  if (!ranged && state.target === 'range') state.target = 'dv';
}

function targetDv(check) {
  if (check.type === 'deathsave') return state.deathPenalty;
  if (check.type === 'initiative') return null;
  if (check.type === 'attack' && check.kind?.ranged && state.target === 'range') return rangeDv(check.kind, state.band, check.mode);
  if (state.target === 'dv') return state.dv;
  if (state.target === 'opposed') return state.opposed;
  return null;
}

function attackOptions(sheet, check) {
  const action = parseAction(state.action);
  const weapon = action.weapon >= 0 ? sheet.weapons[action.weapon] : null;
  const kind = check.kind;
  let html = '';
  if (weapon && !weapon.kind) {
    html += `<label>Type de cette arme (enregistré sur la fiche)
      <select data-ra="kind"><option value="">Choisir…</option>${WEAPON_KINDS.map(
        k => `<option value="${k.id}">${esc(k.label)}</option>`
      ).join('')}</select></label>`;
  }
  if (kind?.autofire) {
    html += `<div class="ra-choice" role="radiogroup" aria-label="Mode de tir">
      <label><input type="radio" name="ra-mode" value="single" ${state.mode !== 'autofire' ? 'checked' : ''}> Tir simple</label>
      <label><input type="radio" name="ra-mode" value="autofire" ${state.mode === 'autofire' ? 'checked' : ''}> Tir automatique (10 balles)</label>
    </div>`;
  }
  if (kind && !kind.ranged) html += '<p class="hint">Mêlée : le défenseur oppose DEX + Esquive + 1d10.</p>';
  return html;
}

function targetSection(check) {
  if (check.type === 'deathsave') {
    return `<label>Pénalité de sauvegarde actuelle (+1 à chaque sauvegarde réussie)
      <input type="number" min="0" max="10" data-ra="deathPenalty" value="${state.deathPenalty}"></label>
      <p class="hint">Réussite si 1d10 ≤ CORPS ${check.target} − pénalité. Un 10 est toujours un échec.</p>`;
  }
  if (check.type === 'initiative') return '<p class="hint">Pas de difficulté : on se classe du plus haut au plus bas.</p>';
  const ranged = isRanged(check);
  const radio = (value, label) =>
    `<label><input type="radio" name="ra-target" value="${value}" ${state.target === value ? 'checked' : ''}> ${label}</label>`;
  return `<div class="ra-choice" role="radiogroup" aria-label="Type de difficulté">
      ${ranged ? radio('range', 'Portée de l’arme') : radio('dv', 'Difficulté (DD)')}
      ${radio('opposed', ranged ? 'Esquive de la cible' : 'Jet adverse')}
      ${ranged ? '' : radio('none', 'Aucune')}
    </div>
    ${
      state.target === 'range' && ranged
        ? `<label>Distance de la cible <select data-ra="band">${rangeBands
            .map((b, i) => {
              const dv = rangeDv(check.kind, i, check.mode);
              return `<option value="${i}" ${state.band === i ? 'selected' : ''} ${dv == null ? 'disabled' : ''}>${b} m${dv == null ? ' (hors de portée)' : ` — DD ${dv}`}</option>`;
            })
            .join('')}</select></label>`
        : ''
    }
    ${
      state.target === 'dv'
        ? `<label>Difficulté <select data-ra="dv">${DIFFICULTIES.map(
            ([v, l]) => `<option value="${v}" ${state.dv === v ? 'selected' : ''}>${l} — DD ${v}</option>`
          ).join('')}</select></label>`
        : ''
    }
    ${
      state.target === 'opposed'
        ? `<label>Résultat du jet adverse <input type="number" min="0" max="60" data-ra="opposed" value="${state.opposed}"></label>`
        : ''
    }`;
}

function modifiers(sheet, check) {
  if (check.type === 'deathsave') return '';
  const box = (key, label, disabled = false) =>
    `<label class="ra-check"><input type="checkbox" data-ra="${key}" ${state[key] ? 'checked' : ''} ${disabled ? 'disabled' : ''}> ${label}</label>`;
  const attack = check.type === 'attack' && check.mode !== 'autofire';
  return `<div class="ra-mods">
    ${attack ? box('aimed', 'Tir visé (−8, tête : dégâts ×2)') : ''}
    ${box('complementary', 'Compétence complémentaire (+1)')}
    ${box('extraTime', 'Prendre 4 fois plus de temps (+1)')}
    <div class="ra-stepper"><span>Conditions difficiles (−2 chacune)</span>
      <button type="button" data-ra-step="situational" data-delta="-1" aria-label="Retirer">−</button><b>${state.situational}</b>
      <button type="button" data-ra-step="situational" data-delta="1" aria-label="Ajouter">+</button></div>
    <div class="ra-stepper"><span>Points de Chance (reste ${sheet.luck})</span>
      <button type="button" data-ra-step="luck" data-delta="-1" aria-label="Retirer">−</button><b>${Math.min(state.luck, sheet.luck)}</b>
      <button type="button" data-ra-step="luck" data-delta="1" aria-label="Ajouter">+</button></div>
  </div>`;
}

function resultView(check) {
  const r = state.result;
  if (!r) return '';
  if (check.type === 'deathsave' && r.deathsave) {
    return `<div class="ra-result ${r.success ? 'ok' : 'ko'}"><span class="ra-die">${r.roll}</span>
      <div><strong>${r.success ? 'Sauvé pour ce tour' : 'Échec : le personnage meurt'}</strong>
      <small>1d10 = ${r.roll} contre ${r.target} ou moins</small></div></div>`;
  }
  const crit = r.critical === 'success' ? ` + ${r.extra} (10 !)` : r.critical === 'failure' ? ` − ${-r.extra} (1 !)` : '';
  const verdict = r.success === null ? '' : r.success ? `Réussite (marge ${r.margin})` : 'Échec';
  let damage = '';
  if (check.type === 'attack' && r.success) {
    damage = state.damage
      ? `<div class="ra-damage"><strong>Dégâts : ${state.damage.total}</strong> <small>${esc(state.damage.formula)} → ${state.damage.rolls.join(', ')}</small>
          ${state.damage.critical ? '<p class="ra-crit">Deux 6 : blessure critique ! +5 dégâts directs, table Corps (ou Tête si tir visé).</p>' : ''}
          ${state.aimed && check.mode !== 'autofire' ? '<p class="hint">Tir visé à la tête : doublez les dégâts qui passent l’armure de tête.</p>' : ''}
          ${state.damage.halfArmor ? '<p class="hint">Arme de mêlée : n’applique que la moitié de l’armure (arrondi sup.).</p>' : '<p class="hint">Retirez le PA de l’armure de la cible, puis elle perd 1 PA si des dégâts passent.</p>'}
        </div>`
      : `<button type="button" class="ra-roll secondary" data-ra-damage>Lancer les dégâts${check.weapon?.damage || check.mode === 'autofire' ? '' : ' (renseignez les dégâts de l’arme sur la fiche)'}</button>`;
  }
  return `<div class="ra-result ${r.success === null ? '' : r.success ? 'ok' : 'ko'}"><span class="ra-die">${r.roll}</span>
    <div><strong>Total ${r.total}${verdict ? ' · ' + verdict : ''}</strong>
    <small>${check.base} + d10 (${r.roll})${crit}${r.dv != null ? ` contre DD ${r.dv}` : ''}</small></div></div>${damage}`;
}

function assistantHtml(player) {
  const sheet = loadSheet(player);
  const check = currentCheck(sheet);
  syncTarget(check);
  const dv = targetDv(check);
  const sum =
    check.type === 'deathsave'
      ? `1d10 ≤ ${check.target - (state.deathPenalty || 0)}`
      : `${formula(check)} = <b>${check.base}</b> + 1d10${dv != null && state.target !== 'none' ? ` contre <b>${dv}</b>` : ''}`;
  return `<div class="ra-step"><h3>1. Que fait votre personnage ?</h3>
      <select data-ra="action" aria-label="Action">${actionOptions(sheet)}</select>
      ${check.type === 'attack' ? attackOptions(sheet, check) : ''}
    </div>
    <div class="ra-step"><h3>2. Contre quoi ?</h3>${targetSection(check)}</div>
    ${check.type === 'deathsave' ? '' : `<div class="ra-step"><h3>3. Bonus et malus</h3>${modifiers(sheet, check)}</div>`}
    <div class="ra-summary"><span>${sum}</span>
      <button type="button" class="ra-roll" data-ra-roll>🎲 Lancer 1d10</button></div>
    <div data-ra-result aria-live="polite">${resultView(check)}</div>
    <h3 class="ra-log-title">Derniers jets de la table</h3>
    <div data-ra-log>${logItems(readLog().slice(0, 6))}</div>`;
}

export function rollAssistantView(player) {
  return `<section class="panel roll-assistant" data-roll-assistant="${player}">${assistantHtml(player)}</section>`;
}

export function bindRollAssistant(scope = document) {
  const root = scope.querySelector('[data-roll-assistant]');
  if (!root) return;
  const player = root.dataset.rollAssistant;
  const render = () => (root.innerHTML = assistantHtml(player));
  const reset = () => {
    state.result = null;
    state.damage = null;
  };

  root.addEventListener('change', event => {
    const el = event.target;
    if (el.name === 'ra-mode') state.mode = el.value;
    else if (el.name === 'ra-target') state.target = el.value;
    else if (el.dataset.ra === 'kind') {
      const sheet = loadSheet(player);
      const index = parseAction(state.action).weapon;
      if (sheet.weapons[index] && weaponKind(el.value)) {
        sheet.weapons[index].kind = el.value;
        localStorage.setItem(sheetKey(player), JSON.stringify(sheet));
      }
    } else if (el.dataset.ra) {
      const key = el.dataset.ra;
      state[key] = el.type === 'checkbox' ? el.checked : ['band', 'dv', 'opposed', 'deathPenalty'].includes(key) ? Number(el.value) : el.value;
      if (key === 'action') {
        state.mode = 'single';
        state.aimed = false;
      }
    }
    reset();
    render();
  });

  root.addEventListener('click', event => {
    const step = event.target.closest('[data-ra-step]');
    if (step) {
      const key = step.dataset.raStep;
      const max = key === 'luck' ? loadSheet(player).luck : 10;
      state[key] = Math.max(0, Math.min(max, state[key] + Number(step.dataset.delta)));
      reset();
      return render();
    }
    if (event.target.closest('[data-ra-roll]')) {
      const sheet = loadSheet(player);
      const check = currentCheck(sheet);
      syncTarget(check);
      const dv = state.target === 'none' ? null : targetDv(check);
      const result = resolveCheck(check, check.type === 'deathsave' ? state.deathPenalty : dv);
      state.result = { ...result, deathsave: check.type === 'deathsave' };
      state.damage = null;
      // La Chance dépensée est retirée de la réserve de la fiche.
      if (check.luck) {
        sheet.luck -= check.luck;
        localStorage.setItem(sheetKey(player), JSON.stringify(sheet));
        state.luck = 0;
      }
      const who = sheet.handle || player.toUpperCase();
      addLog({
        who,
        player,
        label: check.label,
        detail:
          check.type === 'deathsave'
            ? `1d10 = ${result.roll} (≤ ${result.target})`
            : `${check.base} + ${result.roll}${result.extra ? (result.extra > 0 ? ' + ' : ' − ') + Math.abs(result.extra) : ''} = ${result.total}${result.dv != null ? ` contre ${result.dv}` : ''}`,
        outcome: result.success === null ? '' : result.success ? 'réussite' : 'échec',
      });
      return render();
    }
    if (event.target.closest('[data-ra-damage]')) {
      const sheet = loadSheet(player);
      const check = currentCheck(sheet);
      const damage = rollDamage(check, state.result, sheet);
      if (!damage) return;
      state.damage = damage;
      addLog({
        who: sheet.handle || player.toUpperCase(),
        player,
        label: `Dégâts — ${check.weapon?.name || 'mains nues'}`,
        detail: `${damage.formula} = ${damage.total}${damage.critical ? ' · blessure critique' : ''}`,
        outcome: '',
      });
      render();
    }
  });

  const onStorage = event => {
    if (!root.isConnected) return window.removeEventListener('storage', onStorage);
    if (event.key === LOG_KEY) root.querySelector('[data-ra-log]').innerHTML = logItems(readLog().slice(0, 6));
    if (event.key === sheetKey(player) && !root.contains(document.activeElement)) render();
  };
  window.addEventListener('storage', onStorage);
}

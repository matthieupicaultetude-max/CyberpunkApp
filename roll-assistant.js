// Onglet Jets : un dé animé au centre ; en bas, le type de lancer puis l'action.
// L'app affiche caractéristique + compétence (et le malus de blessure) et lance 1d10.
// Chaque jet est ajouté au journal partagé (fia-roll-log-v1), visible en direct par le MJ.
import './roll-assistant.css';
import { SKILL_GROUPS, STATS, skillBase } from './red-rules.js';
import { loadSheet, sheetKey } from './red-sheet.js';
import { WEAPON_KINDS, buildCheck, formula, resolveCheck, weaponKind } from './roll-model.js';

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
    <div class="panel-title"><h3>Jets de la table</h3><button type="button" class="text-button" data-clear-log>Vider</button></div>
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

// ---------------------------------------------------------------- lancer

/** Grandes catégories de lancer et leurs actions, d'après la fiche. */
export function rollCategories(sheet) {
  const weapons = sheet.weapons.flatMap((w, i) => {
    const name = w.name || `arme ${i + 1}`;
    const kind = weaponKind(w.kind);
    const list = [[`attack:${i}:single`, `Attaquer — ${name}`]];
    if (kind?.autofire) list.push([`attack:${i}:autofire`, `Tir automatique — ${name}`]);
    return list;
  });
  return [
    ['combat', 'Combat', [['initiative', 'Initiative'], ...weapons, ['attack:brawl:single', 'Attaquer à mains nues'], ['evade', 'Esquiver']]],
    ['survie', 'Survie et soins', [['deathsave', 'Sauvegarde contre la mort'], ['stabilize', 'Stabiliser un blessé']]],
    ['role', 'Rôle et réputation', [['role', `Capacité de rôle (${sheet.role})`], ['facedown', 'Face-à-face']]],
    ...SKILL_GROUPS.map(([group, skills]) => [`group:${group}`, `Compétences — ${group}`, skills.map(sk => [`skill:${sk[0]}`, sk[1]])]),
    ['stats', 'Caractéristiques', STATS.map(([id, label]) => [`stat:${id}`, label])],
  ];
}

/** Action (pour buildCheck) depuis la valeur du menu. */
export function parseAction(value) {
  const [type, a, b] = value.split(':');
  if (type === 'attack') {
    return a === 'brawl' ? { type, weapon: -1, kind: 'brawl', mode: 'single' } : { type, weapon: Number(a), mode: b || 'single' };
  }
  return { type, id: a };
}

const state = { category: 'group:Corps', action: 'skill:athletics', result: null };

function currentChoice(sheet) {
  const categories = rollCategories(sheet);
  let category = categories.find(([id]) => id === state.category) || categories[0];
  if (!category[2].some(([v]) => v === state.action)) state.action = category[2][0][0];
  state.category = category[0];
  return { categories, category };
}

const DIE = `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon class="ra-die-face" points="50,4 94,40 50,96 6,40"/>
  <polyline class="ra-die-edge" points="6,40 50,58 94,40"/><line class="ra-die-edge" x1="50" y1="58" x2="50" y2="96"/></svg>`;

function dieView(result) {
  const cls = !result ? '' : result.critical === 'success' || result.success === true ? 'ok' : result.critical === 'failure' || result.success === false ? 'ko' : '';
  return `<div class="ra-die3d ${cls}" data-ra-die>${DIE}<span data-ra-face>${result ? result.roll : '10'}</span></div>`;
}

function resultText(check, r) {
  if (!r) return '<p class="ra-hint">Choisissez un lancer, puis touchez le dé.</p>';
  if (check.type === 'deathsave') {
    return `<p class="ra-total ${r.success ? 'ok' : 'ko'}">${r.success ? 'Sauvé' : 'Échec'}</p><p class="ra-detail">1d10 = ${r.roll} · il faut ${r.target} ou moins</p>`;
  }
  const crit = r.critical === 'success' ? `<p class="ra-crit ok">10 ! On relance : +${r.extra}</p>` : r.critical === 'failure' ? `<p class="ra-crit ko">1 ! On relance : −${-r.extra}</p>` : '';
  return `<p class="ra-total">${r.total}</p><p class="ra-detail">${check.base} + ${r.roll}${r.extra ? (r.extra > 0 ? ' + ' : ' − ') + Math.abs(r.extra) : ''}</p>${crit}`;
}

// ---------------------------------------------------------------- favoris

export const favKey = player => `fia-roll-favorites-${player}`;

export function readFavorites(player) {
  try {
    const list = JSON.parse(localStorage.getItem(favKey(player)) || '[]');
    return Array.isArray(list) ? list.filter(v => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function toggleFavorite(player, value) {
  const list = readFavorites(player);
  const next = list.includes(value) ? list.filter(v => v !== value) : [...list, value];
  localStorage.setItem(favKey(player), JSON.stringify(next));
}

/** Retrouve la catégorie et le libellé d'une action (null si elle n'existe plus, ex. arme retirée). */
function findAction(categories, value) {
  for (const [id, , actions] of categories) {
    const found = actions.find(([v]) => v === value);
    if (found) return { category: id, label: found[1] };
  }
  return null;
}

function favoritesView(player, sheet, categories) {
  const items = readFavorites(player)
    .map(value => ({ value, found: findAction(categories, value) }))
    .filter(f => f.found);
  const list = items.length
    ? items
        .map(({ value, found }) => {
          let base = '';
          try {
            const check = buildCheck(sheet, parseAction(value));
            base = check.type === 'deathsave' ? `≤${check.target}` : String(check.base);
          } catch {}
          return `<button type="button" data-ra-pick="${esc(value)}" class="${value === state.action ? 'is-on' : ''}"><span>${esc(found.label.replace(/^Attaquer — /, ''))}</span><b>${base}</b></button>`;
        })
        .join('')
    : '<p class="ra-fav-empty">Touchez « ☆ Ajouter aux favoris » au-dessus du dé.</p>';
  return `<div class="ra-favs" role="navigation" aria-label="Jets favoris"><h3>★ Favoris</h3>${list}</div>`;
}

function assistantHtml(player) {
  const sheet = loadSheet(player);
  const { categories, category } = currentChoice(sheet);
  const action = parseAction(state.action);
  const check = buildCheck(sheet, action);
  const weapon = action.type === 'attack' && action.weapon >= 0 ? sheet.weapons[action.weapon] : null;
  const needsKind = weapon && !weaponKind(weapon.kind);
  const sum = check.type === 'deathsave' ? `Corps ${check.target} · réussite si 1d10 ≤ ${check.target}` : `${formula(check)} = <b>${check.base}</b> + 1d10`;
  const isFav = readFavorites(player).includes(state.action);
  return `<div class="ra-main">${favoritesView(player, sheet, categories)}<div class="ra-stage">
      <div class="ra-current"><strong>${esc(category[2].find(([v]) => v === state.action)?.[1] || '')}</strong>
        <button type="button" class="ra-star ${isFav ? 'is-on' : ''}" data-ra-fav aria-pressed="${isFav}">${isFav ? '★ Favori' : '☆ Ajouter aux favoris'}</button></div>
      <button type="button" class="ra-die-button" data-ra-roll aria-label="Lancer 1d10">${dieView(state.result)}</button>
      <div class="ra-out" aria-live="polite" data-ra-out>${resultText(check, state.result)}</div>
    </div></div>
    <div class="ra-bar">
      <label><span class="sr-only">Type de lancer</span><select data-ra="category">${categories
        .map(([id, label]) => `<option value="${id}" ${id === category[0] ? 'selected' : ''}>${esc(label)}</option>`)
        .join('')}</select></label>
      <label><span class="sr-only">Action</span><select data-ra="action">${category[2]
        .map(([v, label]) => `<option value="${v}" ${v === state.action ? 'selected' : ''}>${esc(label)}</option>`)
        .join('')}</select></label>
      ${needsKind ? `<label class="ra-kind">Type d’arme <select data-ra="kind"><option value="">Choisir…</option>${WEAPON_KINDS.map(k => `<option value="${k.id}">${esc(k.label)}</option>`).join('')}</select></label>` : ''}
      <p class="ra-sum">${sum}</p>
      <button type="button" class="ra-roll" data-ra-roll>Lancer 1d10</button>
    </div>`;
}

export function rollAssistantView(player) {
  return `<section class="roll-assistant" data-roll-assistant="${player}">${assistantHtml(player)}</section>`;
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function bindRollAssistant(scope = document) {
  const root = scope.querySelector('[data-roll-assistant]');
  if (!root) return;
  const player = root.dataset.rollAssistant;
  const render = () => (root.innerHTML = assistantHtml(player));
  let rolling = false;

  root.addEventListener('change', event => {
    const el = event.target;
    if (el.dataset.ra === 'category') state.category = el.value;
    else if (el.dataset.ra === 'action') state.action = el.value;
    else if (el.dataset.ra === 'kind') {
      const sheet = loadSheet(player);
      const action = parseAction(state.action);
      if (sheet.weapons[action.weapon] && weaponKind(el.value)) {
        sheet.weapons[action.weapon].kind = el.value;
        localStorage.setItem(sheetKey(player), JSON.stringify(sheet));
      }
    }
    state.result = null;
    render();
  });

  root.addEventListener('click', event => {
    if (rolling) return;
    if (event.target.closest('[data-ra-fav]')) {
      toggleFavorite(player, state.action);
      return render();
    }
    const pick = event.target.closest('[data-ra-pick]');
    if (pick) {
      const found = findAction(rollCategories(loadSheet(player)), pick.dataset.raPick);
      if (found) {
        state.category = found.category;
        state.action = pick.dataset.raPick;
        state.result = null;
      }
      return render();
    }
    if (!event.target.closest('[data-ra-roll]')) return;
    const sheet = loadSheet(player);
    currentChoice(sheet);
    const check = buildCheck(sheet, parseAction(state.action));
    const result = resolveCheck(check, check.type === 'deathsave' ? 0 : undefined);
    const finish = () => {
      rolling = false;
      state.result = result;
      render();
      root.querySelector('[data-ra-die]')?.classList.add('landed');
    };
    addLog({
      who: sheet.handle || player.toUpperCase(),
      player,
      label: check.label,
      detail:
        check.type === 'deathsave'
          ? `1d10 = ${result.roll} (≤ ${result.target})`
          : `${check.base} + ${result.roll}${result.extra ? (result.extra > 0 ? ' + ' : ' − ') + Math.abs(result.extra) : ''} = ${result.total}`,
      outcome: check.type === 'deathsave' ? (result.success ? 'réussite' : 'échec') : '',
    });
    if (reducedMotion()) return finish();
    // Animation : le dé tourne et affiche des faces au hasard, puis s'arrête sur le résultat.
    rolling = true;
    state.result = null;
    render();
    const die = root.querySelector('[data-ra-die]');
    const face = root.querySelector('[data-ra-face]');
    die.classList.add('rolling');
    root.querySelector('[data-ra-out]').innerHTML = '<p class="ra-hint">…</p>';
    const timer = setInterval(() => (face.textContent = 1 + Math.floor(Math.random() * 10)), 70);
    setTimeout(() => {
      clearInterval(timer);
      finish();
    }, 900);
  });

  const onStorage = event => {
    if (!root.isConnected) return window.removeEventListener('storage', onStorage);
    if ((event.key === sheetKey(player) || event.key === favKey(player)) && !rolling && !root.contains(document.activeElement)) render();
  };
  window.addEventListener('storage', onStorage);
}

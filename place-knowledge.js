// Fiches de lieu enrichies : illustration du wiki, histoire, secrets et battle map,
// avec des connaissances que le MJ active pour chaque joueur (synchronisées via la campagne).
import './place-knowledge.css';
import { loreFor, plateauMap, wikiFilePage, wikiPage } from './place-lore.js';

export const KNOWLEDGE_KEY = 'fia-place-knowledge-v1';
const BATTLEMAP_PREFIX = 'fia-battlemap-';
const PLAYERS = [
  ['j1', 'J1'],
  ['j2', 'J2'],
];
// Ce que les joueurs voient tant que le MJ n'a rien changé.
const DEFAULTS = { history: true, secrets: false, battlemap: false };
const BLOCK_LABELS = { history: 'Histoire du lieu', secrets: 'Rumeurs & secrets', battlemap: 'Battle map' };
const MAX_UPLOAD = 15 * 1024 * 1024;
const MAX_SIDE = 1800;

const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function readState() {
  try {
    const data = JSON.parse(localStorage.getItem(KNOWLEDGE_KEY) || '{}');
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

export function isVisible(state, key, block, player) {
  const value = state[key]?.[block]?.[player];
  return typeof value === 'boolean' ? value : DEFAULTS[block];
}

function setVisible(key, block, player, value) {
  const state = readState();
  state[key] ??= {};
  state[key][block] ??= {};
  state[key][block][player] = value;
  localStorage.setItem(KNOWLEDGE_KEY, JSON.stringify(state));
}

function customBattlemap(key) {
  try {
    return localStorage.getItem(BATTLEMAP_PREFIX + key);
  } catch {
    return null;
  }
}

function battlemapFor(lore) {
  return customBattlemap(lore.key) || plateauMap(lore, import.meta.env.BASE_URL);
}

/** Illustration du lieu (en tête de la fiche). */
export function placeIllustrationView(place) {
  const lore = loreFor(place.id);
  if (!lore) return '';
  // Le wiki refuse les images demandées avec le Referer d'un autre site : on n'en envoie pas.
  return `<figure class="place-photo photo-loaded">
    <img src="${esc(lore.image)}" alt="${esc(place.name)}" loading="lazy" referrerpolicy="no-referrer"
      onerror="this.closest('figure').classList.add('photo-error')">
    <figcaption>Illustration : <a href="${esc(wikiFilePage(lore.imageFile))}" target="_blank" rel="noopener noreferrer">Cyberpunk Wiki ↗</a></figcaption>
  </figure>`;
}

function toggles(lore, block, state) {
  return `<div class="knowledge-toggles" role="group" aria-label="Visible pour">
    ${PLAYERS.map(
      ([id, label]) => `<label><input type="checkbox" data-knowledge-toggle="${block}" data-player="${id}"
        ${isVisible(state, lore.key, block, id) ? 'checked' : ''}> ${label}</label>`
    ).join('')}
  </div>`;
}

function blockView(lore, block, text, profile, state) {
  const mj = profile === 'mj';
  if (!mj && !isVisible(state, lore.key, block, profile)) return '';
  return `<section class="knowledge-block ${block}">
    <div class="knowledge-head"><h3>${BLOCK_LABELS[block]}</h3>${mj ? toggles(lore, block, state) : ''}</div>
    <p>${esc(text)}</p>
  </section>`;
}

function battlemapView(lore, profile, state) {
  const mj = profile === 'mj';
  const map = battlemapFor(lore);
  const custom = Boolean(customBattlemap(lore.key));
  if (!mj && (!map || !isVisible(state, lore.key, 'battlemap', profile))) return '';
  return `<section class="knowledge-block battlemap">
    <div class="knowledge-head"><h3>${BLOCK_LABELS.battlemap}</h3>${mj && map ? toggles(lore, 'battlemap', state) : ''}</div>
    ${
      map
        ? `<button type="button" class="battlemap-thumb" data-open-battlemap><img src="${esc(map)}" alt="Battle map : ${esc(lore.article)}"><span>Agrandir ⤢</span></button>`
        : '<p class="hint">Aucune battle map pour ce lieu.</p>'
    }
    ${
      mj
        ? `<div class="battlemap-tools">
            <label class="text-button">${map ? 'Remplacer' : 'Ajouter'} une battle map (image)
              <input type="file" accept="image/png,image/jpeg,image/webp" data-battlemap-upload hidden></label>
            ${custom ? '<button type="button" class="text-button" data-battlemap-remove>Retirer l’image ajoutée</button>' : ''}
            <small data-battlemap-status role="status"></small>
          </div>`
        : ''
    }
  </section>`;
}

function knowledgeView(place, profile) {
  const lore = loreFor(place.id);
  if (!lore) return '';
  const state = readState();
  const mj = profile === 'mj';
  return `${mj ? '<p class="knowledge-intro">Cochez ce que chaque joueur peut voir. Les changements apparaissent en direct chez eux.</p>' : ''}
    ${blockView(lore, 'history', lore.history, profile, state)}
    ${blockView(lore, 'secrets', lore.secrets, profile, state)}
    ${battlemapView(lore, profile, state)}
    <a class="knowledge-source" href="${esc(wikiPage(lore.article))}" target="_blank" rel="noopener noreferrer">Source : Cyberpunk Wiki — ${esc(lore.article)} ↗</a>`;
}

/** Zone de connaissances à placer dans la fiche du lieu. */
export function placeKnowledgeView(place, profile) {
  if (!loreFor(place.id)) return '';
  return `<div class="place-knowledge" data-place-knowledge>${knowledgeView(place, profile)}</div>`;
}

function downscale(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image illisible.'));
    };
    img.src = url;
  });
}

function openViewer(src, title) {
  const dialog = document.createElement('dialog');
  dialog.className = 'battlemap-viewer';
  dialog.innerHTML = `<div class="battlemap-viewer-top"><span>${esc(title)}</span><button type="button" aria-label="Fermer">×</button></div>
    <div class="battlemap-viewer-body"><img src="${esc(src)}" alt="${esc(title)}"></div>`;
  document.body.append(dialog);
  const img = dialog.querySelector('img');
  img.addEventListener('click', () => img.classList.toggle('zoomed'));
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('close', () => dialog.remove());
  dialog.showModal();
}

/** Active les interactions de la fiche ; renvoie une fonction d'arrêt. */
export function bindPlaceKnowledge(container, place, profile) {
  const root = container.querySelector('[data-place-knowledge]');
  const lore = loreFor(place.id);
  if (!root || !lore) return () => {};

  const render = () => {
    root.innerHTML = knowledgeView(place, profile);
    bind();
  };

  function bind() {
    root.querySelectorAll('[data-knowledge-toggle]').forEach(input => {
      input.onchange = () => setVisible(lore.key, input.dataset.knowledgeToggle, input.dataset.player, input.checked);
    });
    root.querySelector('[data-open-battlemap]')?.addEventListener('click', () =>
      openViewer(battlemapFor(lore), `Battle map — ${place.name}`)
    );
    const status = root.querySelector('[data-battlemap-status]');
    root.querySelector('[data-battlemap-upload]')?.addEventListener('change', async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > MAX_UPLOAD) {
        status.textContent = 'Choisissez une image PNG, JPG ou WebP de 15 Mo maximum.';
        return;
      }
      status.textContent = 'Préparation de l’image…';
      try {
        localStorage.setItem(BATTLEMAP_PREFIX + lore.key, await downscale(file));
        render();
      } catch (error) {
        status.textContent = error?.name === 'QuotaExceededError' ? 'Stockage plein sur cet appareil.' : 'Image illisible.';
      }
    });
    root.querySelector('[data-battlemap-remove]')?.addEventListener('click', () => {
      localStorage.removeItem(BATTLEMAP_PREFIX + lore.key);
      render();
    });
  }

  // Mise à jour en direct quand le MJ (autre appareil ou onglet) change une visibilité ou une battle map.
  const onStorage = event => {
    if (event.key === KNOWLEDGE_KEY || event.key === BATTLEMAP_PREFIX + lore.key) render();
  };
  window.addEventListener('storage', onStorage);
  bind();
  return () => window.removeEventListener('storage', onStorage);
}

// Onglet MJ « Ambiance » : choisir une scène et la lancer sur tous les appareils.
import { SCENES_KEY, addScene, allScenes, normalizeCustom, thumbURL, watchURL } from './model.js';
import { liveScene, setLive } from './overlay.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const readCustom = () => {
  try {
    return normalizeCustom(JSON.parse(localStorage.getItem(SCENES_KEY)) || []);
  } catch {
    return [];
  }
};

let flash = '';

function card(s, liveId, custom) {
  const on = s.id === liveId;
  const thumb = thumbURL(s.video || s.music);
  return `<article class="amb-scene ${on ? 'is-live' : ''}">
    <div class="amb-thumb">${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" onerror="this.remove()">` : ''}${on ? '<span class="amb-onair">● EN COURS</span>' : ''}</div>
    <div class="amb-info">
      <h3>${esc(s.name)}</h3>
      ${s.place ? `<small>${esc(s.place)}</small>` : ''}
      <p class="amb-media">${s.video ? `<a href="${esc(watchURL(s.video))}" target="_blank" rel="noopener">▶ Vidéo</a>` : ''}${s.music ? `<a href="${esc(watchURL(s.music))}" target="_blank" rel="noopener">♪ Musique</a>` : ''}</p>
      <div class="amb-row">
        ${on ? `<button type="button" class="amb-stop" data-amb-off>■ Arrêter</button>` : `<button type="button" class="primary" data-amb-go="${esc(s.id)}">▶ Lancer</button>`}
        ${custom ? `<button type="button" class="amb-del" data-amb-del="${esc(s.id)}" title="Supprimer la scène">✕</button>` : ''}
      </div>
    </div>
  </article>`;
}

export function ambianceView() {
  const custom = readCustom();
  const liveId = liveScene()?.scene.id || '';
  const ids = new Set(custom.map(s => s.id));
  return `<div class="amb-page" data-amb-page>
    <div class="amb-grid">${allScenes(custom).map(s => card(s, liveId, ids.has(s.id))).join('')}</div>
    <details class="amb-new">
      <summary>+ Nouvelle scène</summary>
      <form data-amb-form>
        <label>Nom<input name="name" maxlength="60" required placeholder="Ex. Ruelle de Kabuki sous la pluie"></label>
        <label>Lieu<input name="place" maxlength="80" placeholder="Quartier · sous-quartier"></label>
        <label>Vidéo YouTube<input name="video" maxlength="300" placeholder="https://www.youtube.com/watch?v=…"></label>
        <label>Musique YouTube<input name="music" maxlength="300" placeholder="Lien d'une musique (facultatif)"></label>
        <label>Texte lu par les joueurs<textarea name="text" maxlength="600" rows="3"></textarea></label>
        <button class="primary">Ajouter</button>
      </form>
    </details>
    <p class="amb-flash" role="status">${esc(flash)}</p>
  </div>`;
}

function rerender() {
  const page = document.querySelector('[data-amb-page]');
  if (!page) return;
  const open = page.querySelector('.amb-new')?.open;
  page.outerHTML = ambianceView();
  if (open) document.querySelector('[data-amb-page] .amb-new').open = true;
  bindAmbiance();
}

let listening = false;
export function bindAmbiance() {
  const page = document.querySelector('[data-amb-page]');
  if (!page) return;
  flash = '';
  page.querySelectorAll('[data-amb-go]').forEach(b => (b.onclick = () => setLive(b.dataset.ambGo)));
  page.querySelectorAll('[data-amb-off]').forEach(b => (b.onclick = () => setLive(null)));
  page.querySelectorAll('[data-amb-del]').forEach(
    b =>
      (b.onclick = () => {
        if (liveScene()?.scene.id === b.dataset.ambDel) setLive(null);
        localStorage.setItem(SCENES_KEY, JSON.stringify(readCustom().filter(s => s.id !== b.dataset.ambDel)));
        rerender();
      }),
  );
  page.querySelector('[data-amb-form]').onsubmit = e => {
    e.preventDefault();
    const res = addScene(readCustom(), Object.fromEntries(new FormData(e.target)));
    if (res.error) {
      page.querySelector('.amb-flash').textContent = res.error;
      return;
    }
    localStorage.setItem(SCENES_KEY, JSON.stringify(res.list));
    flash = `Scène « ${res.scene.name} » ajoutée.`;
    rerender();
    flash = '';
  };
  if (!listening) {
    listening = true;
    window.addEventListener('fia-ambiance', rerender);
    window.addEventListener('storage', e => {
      if (e.key === null || e.key?.startsWith('fia-ambiance')) rerender();
    });
  }
}

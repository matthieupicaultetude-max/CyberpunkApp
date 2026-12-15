// Scène d'ambiance en cours, affichée sur tous les appareils par-dessus l'app.
// Plein écran (vidéo en fond, titre, texte) ou réduite en vignette, au choix de chaque appareil.
// Elle vit hors de #app, donc la musique continue quand on change d'onglet.
import './ambiance.css';
import { LIVE_KEY, SCENES_KEY, allScenes, embedSrc, normalizeLive } from './model.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const isMJ = () => {
  try {
    return sessionStorage.getItem('fia-session') === 'mj';
  } catch {
    return false;
  }
};

export const liveScene = () => {
  const live = normalizeLive(read(LIVE_KEY, null));
  const scene = live && allScenes(read(SCENES_KEY, [])).find(s => s.id === live.id);
  return scene ? { live, scene } : null;
};

/** Lance (ou arrête avec null) une scène pour toute la table. */
export function setLive(id) {
  if (id) localStorage.setItem(LIVE_KEY, JSON.stringify({ id, at: Date.now() }));
  else localStorage.removeItem(LIVE_KEY);
  window.dispatchEvent(new CustomEvent('fia-ambiance'));
}

// État propre à l'appareil.
const st = { key: '', mini: false, sound: true, root: null };

function frame(src, cls, title) {
  return `<iframe class="${cls}" src="${esc(src)}" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1"></iframe>`;
}

// La vidéo passe en sourdine quand une musique est prévue (la musique fait le son).
const videoMuted = scene => !!scene.music || !st.sound;

function build({ scene }) {
  const mj = isMJ();
  const root = document.createElement('section');
  root.className = 'amb';
  root.setAttribute('aria-label', `Scène d'ambiance : ${scene.name}`);
  root.innerHTML = `<div class="amb-bg">${
    scene.video ? frame(embedSrc(scene.video, { start: scene.videoStart, mute: videoMuted(scene) }), 'amb-video', scene.name) : '<div class="amb-novideo"></div>'
  }</div><div class="amb-shade"></div>
  <div class="amb-card">
    ${scene.place ? `<small class="amb-place">${esc(scene.place)}</small>` : ''}
    <h2 class="amb-name">${esc(scene.name)}</h2>
    ${scene.text ? `<p class="amb-text">${esc(scene.text)}</p>` : ''}
    <div class="amb-actions">
      <button type="button" data-amb-sound></button>
      <button type="button" data-amb-size></button>
      ${mj ? '<button type="button" class="amb-stop" data-amb-stop>■ Arrêter</button>' : ''}
    </div>
  </div>
  <div class="amb-audio" aria-hidden="true"></div>`;
  root.querySelector('[data-amb-size]').onclick = () => {
    st.mini = !st.mini;
    paint(scene);
  };
  root.querySelector('[data-amb-sound]').onclick = () => {
    st.sound = !st.sound;
    applySound(scene, true);
    paint(scene);
  };
  root.querySelector('[data-amb-stop]')?.addEventListener('click', () => setLive(null));
  root.querySelector('.amb-shade').onclick = () => {
    if (!st.mini) {
      st.mini = true;
      paint(scene);
    }
  };
  return root;
}

// (Re)crée la musique ou rend le son à la vidéo. Appelé au lancement et à chaque bascule du son :
// le geste de l'utilisateur débloque la lecture sonore si le navigateur l'avait bloquée.
function applySound(scene, reloadVideo) {
  const audio = st.root.querySelector('.amb-audio');
  audio.innerHTML = scene.music && st.sound ? frame(embedSrc(scene.music, { start: scene.musicStart }), 'amb-music', `Musique : ${scene.name}`) : '';
  const video = st.root.querySelector('.amb-video');
  if (reloadVideo && video && !scene.music) video.src = embedSrc(scene.video, { start: scene.videoStart, mute: videoMuted(scene) });
}

function paint(scene) {
  const r = st.root;
  r.classList.toggle('is-mini', st.mini);
  const sound = r.querySelector('[data-amb-sound]');
  sound.textContent = st.sound ? '🔊 Son' : '🔇 Muet';
  sound.title = st.sound ? 'Couper le son sur cet appareil (pas de son ? touchez deux fois)' : 'Remettre le son';
  const size = r.querySelector('[data-amb-size]');
  size.textContent = st.mini ? '⤢ Agrandir' : '— Réduire';
  r.querySelector('.amb-text')?.toggleAttribute('hidden', st.mini);
}

function refresh() {
  const cur = liveScene();
  if (!cur) {
    st.root?.remove();
    st.root = null;
    st.key = '';
    return;
  }
  const key = `${cur.live.id}@${cur.live.at}`;
  if (key === st.key && st.root?.isConnected) return;
  st.root?.remove();
  st.key = key;
  // Le MJ garde la main sur l'app : la scène s'ouvre réduite chez lui, en grand chez les joueurs.
  st.mini = isMJ();
  st.root = build(cur);
  document.body.append(st.root);
  applySound(cur.scene, false);
  paint(cur.scene);
}

let started = false;
/** À appeler une fois au démarrage de l'app. */
export function startAmbiance() {
  if (started) return;
  started = true;
  window.addEventListener('storage', e => {
    if (e.key === null || e.key === LIVE_KEY || e.key === SCENES_KEY) refresh();
  });
  window.addEventListener('fia-ambiance', refresh);
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && st.root && !st.mini) {
      st.mini = true;
      const cur = liveScene();
      if (cur) paint(cur.scene);
    }
  });
  refresh();
}

// Scènes d'ambiance : le MJ lance une scène (vidéo YouTube + musique) qui s'ouvre sur tous les appareils.
// Règles pures, testées sans navigateur.

export const LIVE_KEY = 'fia-ambiance-v1'; // { id, at } de la scène en cours, ou null
export const SCENES_KEY = 'fia-ambiance-scenes-v1'; // scènes ajoutées par le MJ
export const MAX_SCENES = 40;

/** Scènes fournies avec l'app. */
export const BUILTIN_SCENES = [
  {
    id: 'afterlife',
    name: 'Afterlife',
    place: 'Watson · Little China',
    text: 'Une ancienne morgue reconvertie en bar de légende. Néons verts, basses sourdes, mercs au comptoir et fixeurs dans les alcôves. Claire sert un verre au nom d’un mort. Qui cherchez-vous ce soir ?',
    video: 'pw3USRpEAqc', // The Afterlife | Cyberpunk 2077 | Cinematic Gameplay (Precord Gaming) : balade jusqu'au bar
    videoStart: 0,
    videoDuration: 418, // 6:58
    music: 'DkT0GPki6Fg', // Cyberpunk 2077 Ambience & Music | Afterlife (Minstrel Chief), 1 h
    musicStart: 0,
  },
];

const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** Identifiant YouTube (11 caractères) depuis un lien watch, youtu.be, shorts, embed, live ou un identifiant nu. */
export function youtubeId(input) {
  const raw = String(input ?? '').trim();
  if (!raw) return '';
  if (ID_RE.test(raw)) return raw;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
  } catch {
    return '';
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id = '';
  if (host === 'youtu.be') id = url.pathname.split('/')[1] || '';
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.searchParams.get('v') || '';
    const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
    if (!id && m) id = m[1];
  }
  return ID_RE.test(id) ? id : '';
}

/** Seconde de départ lue dans un lien (?t=90, ?t=1m30s, &start=90). */
export function youtubeStart(input) {
  const raw = String(input ?? '').trim();
  let t = '';
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
    t = url.searchParams.get('t') || url.searchParams.get('start') || '';
  } catch {
    return 0;
  }
  if (/^\d+s?$/.test(t)) return parseInt(t, 10);
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!m || !t) return 0;
  return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
}

const secs = v => Math.max(0, Math.min(86400, Math.trunc(Number(v)) || 0));

/** Scène propre : nom obligatoire, au moins une vidéo ou une musique valide. */
export function normalizeScene(s) {
  const video = youtubeId(s?.video);
  const music = youtubeId(s?.music);
  const name = clip(s?.name, 60);
  if (!name || (!video && !music)) return null;
  return {
    id: clip(s?.id, 24).replace(/[^a-z0-9-]/gi, '') || null,
    name,
    place: clip(s?.place, 80),
    text: clip(s?.text, 600),
    video,
    videoStart: secs(s?.videoStart ?? youtubeStart(s?.video)),
    videoDuration: secs(s?.videoDuration),
    music,
    musicStart: secs(s?.musicStart ?? youtubeStart(s?.music)),
  };
}

/** Liste des scènes ajoutées par le MJ (identifiants uniques, ne masquent pas les scènes fournies). */
export function normalizeCustom(list) {
  const seen = new Set(BUILTIN_SCENES.map(s => s.id));
  return (Array.isArray(list) ? list : [])
    .map(normalizeScene)
    .filter(s => s && s.id && !seen.has(s.id) && seen.add(s.id))
    .slice(0, MAX_SCENES);
}

/** Ajoute une scène saisie par le MJ. Renvoie { list, scene } ou { error }. */
export function addScene(list, input, now = Date.now()) {
  const scene = normalizeScene({ ...input, id: 'c' + now.toString(36) });
  if (!clip(input?.name, 60)) return { error: 'Donnez un nom à la scène.' };
  if (!scene) return { error: 'Collez un lien YouTube valide (vidéo ou musique).' };
  return { scene, list: normalizeCustom([...normalizeCustom(list), scene]) };
}

export const allScenes = custom => [...BUILTIN_SCENES, ...normalizeCustom(custom)];

/** Scène en cours : { id, at, seek? } ; seek = { f (fraction 0-1 de la vidéo), n (horodatage de la demande) }. */
export function normalizeLive(v) {
  if (!v || typeof v !== 'object' || typeof v.id !== 'string' || !v.id) return null;
  const live = { id: clip(v.id, 24), at: Number.isFinite(Number(v.at)) ? Number(v.at) : 0 };
  const f = Number(v.seek?.f);
  if (Number.isFinite(f) && f >= 0 && f < 1) live.seek = { f, n: Number(v.seek.n) || 0 };
  return live;
}

/**
 * Moments à prévisualiser. YouTube fournit, pour toute vidéo, l'image de couverture et trois images
 * tirées à environ 1/4, 1/2 et 3/4 de la durée (hq1, hq2, hq3).
 */
export const MOMENTS = [
  { f: 0, img: 'hqdefault', label: 'Début' },
  { f: 0.25, img: 'hq1', label: '1/4' },
  { f: 0.5, img: 'hq2', label: 'Milieu' },
  { f: 0.75, img: 'hq3', label: '3/4' },
];
export const momentThumb = (id, m) => (ID_RE.test(String(id)) ? `https://i.ytimg.com/vi/${id}/${m.img}.jpg` : '');

/** Durée lisible : 418 → « 6:58 ». */
export function clock(t) {
  const s = Math.max(0, Math.round(Number(t) || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}

/**
 * Adresse d'intégration YouTube. `mute` pour la vidéo de fond (lecture auto toujours permise),
 * `loop` relance en boucle (YouTube exige playlist=<id> pour boucler une seule vidéo).
 */
export function embedSrc(id, { start = 0, mute = false, controls = false, origin = '' } = {}) {
  if (!ID_RE.test(String(id))) return '';
  const p = new URLSearchParams({
    autoplay: '1',
    mute: mute ? '1' : '0',
    loop: '1',
    playlist: id,
    controls: controls ? '1' : '0',
    playsinline: '1',
    rel: '0',
    iv_load_policy: '3',
    disablekb: '1',
    modestbranding: '1',
    enablejsapi: '1', // pour sauter à un moment précis (seekTo par postMessage)
  });
  if (origin) p.set('origin', origin);
  if (start > 0) p.set('start', String(secs(start)));
  return `https://www.youtube.com/embed/${id}?${p}`;
}

export const thumbURL = id => (ID_RE.test(String(id)) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '');
export const watchURL = id => (ID_RE.test(String(id)) ? `https://www.youtube.com/watch?v=${id}` : '');

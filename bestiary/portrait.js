// Illustrations du wiki pour les jetons SVG : <image> ne connaît pas referrerpolicy, on passe par un blob
// chargé sans référent (le serveur d'images autorise le CORS).
const cache = new Map(); // url -> blob: | 'pending' | 'error'
const listeners = new Set();

export function onPortraitReady(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** URL utilisable tout de suite (blob en cache) ou '' le temps du chargement. */
export function portraitUrl(url) {
  if (!url || typeof fetch !== 'function') return '';
  const hit = cache.get(url);
  if (hit && hit !== 'pending' && hit !== 'error') return hit;
  if (!hit) {
    cache.set(url, 'pending');
    fetch(url, { referrerPolicy: 'no-referrer', credentials: 'omit' })
      .then(r => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then(blob => {
        cache.set(url, URL.createObjectURL(blob));
        listeners.forEach(fn => fn());
      })
      .catch(() => cache.set(url, 'error'));
  }
  return '';
}

// Synchronisation des données de l'application entre appareils via Firebase (Firestore).
//
// Principe : l'application continue d'écrire dans localStorage comme avant. Ce module observe
// les écritures sur les clés partagées (voir isSyncedKey) et les envoie dans la campagne
// campaigns/{CODE}/kv/{clé}. Les changements reçus des autres appareils sont réécrits dans
// localStorage puis signalés par un événement « storage », auquel l'application réagit déjà.
// La dernière écriture l'emporte, clé par clé.

import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { firebaseConfig } from './firebase-config.js';
import { chunkId, isSyncedKey, joinValue, normalizeCampaignCode, splitValue } from './sync-model.js';

const CAMPAIGN_KEY = 'fia-campaign';
const FLUSH_DELAY = 600;

const nativeSet = Storage.prototype.setItem;
const nativeRemove = Storage.prototype.removeItem;

let db = null;
let campaign = null;
let status = 'local';
let clientId = '';
const lastSynced = new Map(); // clé → dernière valeur partagée (null = supprimée)
const remoteRev = new Map(); // clé → { rev, n } de la dernière version connue
const timers = new Map(); // clé → écriture locale en attente d'envoi

export const syncConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export function getCampaign() {
  try {
    return localStorage.getItem(CAMPAIGN_KEY);
  } catch {
    return null;
  }
}

function setStatus(next, detail = '') {
  status = next;
  renderBadge(detail);
}

function getClientId() {
  let id = localStorage.getItem('fia-client-id');
  if (!id) {
    id = Math.random().toString(36).slice(2, 10);
    nativeSet.call(localStorage, 'fia-client-id', id);
  }
  return id;
}

// ---------------------------------------------------------------- envoi des changements locaux

function patchStorage() {
  Storage.prototype.setItem = function (key, value) {
    nativeSet.call(this, key, value);
    if (this === window.localStorage && isSyncedKey(key)) schedule(key);
  };
  Storage.prototype.removeItem = function (key) {
    nativeRemove.call(this, key);
    if (this === window.localStorage && isSyncedKey(key)) schedule(key);
  };
}

function schedule(key) {
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => flush(key), FLUSH_DELAY));
}

function kvRef(key) {
  return doc(db, 'campaigns', campaign, 'kv', key);
}

function chunkRef(id) {
  return doc(db, 'campaigns', campaign, 'chunks', id);
}

async function flush(key) {
  timers.delete(key);
  if (!db) return;
  const value = localStorage.getItem(key);
  if (lastSynced.has(key) && lastSynced.get(key) === value) return;

  const rev = `${Date.now().toString(36)}-${clientId}`;
  const parts = value === null ? [] : splitValue(value);
  const batch = writeBatch(db);
  batch.set(kvRef(key), {
    rev,
    n: parts.length,
    deleted: value === null,
    c0: parts[0] ?? '',
    by: clientId,
    at: serverTimestamp(),
  });
  parts.slice(1).forEach((part, i) => batch.set(chunkRef(chunkId(key, rev, i + 1)), { v: part }));
  const previous = remoteRev.get(key);
  if (previous) {
    for (let i = 1; i < previous.n; i++) batch.delete(chunkRef(chunkId(key, previous.rev, i)));
  }
  lastSynced.set(key, value);
  remoteRev.set(key, { rev, n: parts.length });
  try {
    setStatus('envoi');
    await batch.commit();
    setStatus('ok');
  } catch (error) {
    console.error('[synchro] envoi impossible', key, error);
    lastSynced.delete(key);
    setStatus('erreur', error?.code || '');
  }
}

// ---------------------------------------------------------------- réception des changements

async function applyRemote(snapshot) {
  const key = snapshot.id;
  const data = snapshot.data();
  if (!data || !isSyncedKey(key)) return;
  if (remoteRev.get(key)?.rev === data.rev) return; // déjà connue (dont nos propres envois)
  if (timers.has(key)) return; // une modification locale plus récente va partir

  let value = null;
  if (!data.deleted) {
    if (data.n <= 1) {
      value = data.c0 ?? '';
    } else {
      const rest = await Promise.all(
        Array.from({ length: data.n - 1 }, (_, i) =>
          getDoc(chunkRef(chunkId(key, data.rev, i + 1))).then(s => s.data()?.v)
        )
      );
      value = joinValue([data.c0, ...rest], data.n);
      if (value === null) return; // version remplacée entre-temps : la suivante arrivera
    }
  }
  remoteRev.set(key, { rev: data.rev, n: data.n });
  lastSynced.set(key, value);

  const oldValue = localStorage.getItem(key);
  if (oldValue === value) return;
  try {
    if (value === null) nativeRemove.call(localStorage, key);
    else nativeSet.call(localStorage, key, value);
  } catch (error) {
    console.error('[synchro] stockage local impossible', key, error);
    return;
  }
  window.dispatchEvent(
    new StorageEvent('storage', { key, oldValue, newValue: value, storageArea: localStorage, url: location.href })
  );
  window.dispatchEvent(new CustomEvent('fia-sync', { detail: { key } }));
}

// ---------------------------------------------------------------- démarrage

function waitForUser(auth) {
  return new Promise((resolve, reject) => {
    const stop = onAuthStateChanged(
      auth,
      user => {
        stop();
        if (user) resolve(user);
        else signInAnonymously(auth).then(cred => resolve(cred.user), reject);
      },
      reject
    );
  });
}

async function connect(code) {
  setStatus('connexion');
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  // Tests locaux uniquement : VITE_FIREBASE_EMULATOR=hôte (ex. 127.0.0.1) au lancement de Vite.
  const emulator = import.meta.env.VITE_FIREBASE_EMULATOR;
  if (emulator) connectAuthEmulator(auth, `http://${emulator}:9099`, { disableWarnings: true });
  await waitForUser(auth);
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (emulator) connectFirestoreEmulator(db, emulator, 8080);
  campaign = code;

  // 1. Ce qui existe déjà dans la campagne remplace les données locales.
  const kv = collection(db, 'campaigns', campaign, 'kv');
  const initial = await getDocs(kv);
  const remoteKeys = new Set();
  for (const snapshot of initial.docs) {
    remoteKeys.add(snapshot.id);
    await applyRemote(snapshot);
  }
  // 2. Ce qui n'existe que sur cet appareil est envoyé (permet au MJ d'amorcer la campagne).
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (isSyncedKey(key) && !remoteKeys.has(key)) schedule(key);
  }
  // 3. Écoute en direct.
  onSnapshot(
    kv,
    { includeMetadataChanges: true },
    snapshot => {
      for (const change of snapshot.docChanges()) {
        if (change.type !== 'removed') applyRemote(change.doc).catch(e => console.error('[synchro]', e));
      }
      setStatus(snapshot.metadata.fromCache ? 'hors-ligne' : 'ok');
    },
    error => {
      console.error('[synchro] écoute interrompue', error);
      setStatus('erreur', error?.code || '');
    }
  );
  setStatus('ok');
}

/**
 * Prépare la synchronisation avant le lancement de l'application.
 * Ne rejette jamais : en cas d'échec, l'application démarre en mode local.
 */
export async function startSync({ timeout = 6000 } = {}) {
  if (!syncConfigured) return;
  clientId = getClientId();
  let code = getCampaign();
  if (code === null) code = await askCampaign();
  code = normalizeCampaignCode(code);
  renderBadge();
  if (!code) return setStatus('local');
  patchStorage();
  const connecting = connect(code).catch(error => {
    console.error('[synchro] connexion impossible', error);
    setStatus('erreur', error?.code || '');
  });
  await Promise.race([connecting, new Promise(resolve => setTimeout(resolve, timeout))]);
}

// ---------------------------------------------------------------- interface

const LABELS = {
  local: 'Local',
  connexion: 'Connexion…',
  envoi: 'Envoi…',
  ok: 'Synchronisé',
  'hors-ligne': 'Hors ligne',
  erreur: 'Erreur de synchro',
};

function renderBadge(detail = '') {
  if (!syncConfigured) return;
  let badge = document.querySelector('#fia-sync-badge');
  if (!badge) {
    badge = document.createElement('button');
    badge.id = 'fia-sync-badge';
    badge.type = 'button';
    badge.addEventListener('click', () => askCampaign(true));
    (document.querySelector('[data-sync-slot]') || document.body).append(badge);
  }
  badge.dataset.status = status;
  const code = campaign || normalizeCampaignCode(getCampaign());
  badge.textContent = `● ${LABELS[status]}${code ? ' · ' + code : ''}`;
  badge.title = detail ? `${LABELS[status]} (${detail})` : 'Changer de campagne';
}

/** Affiche la fenêtre de choix de campagne. Renvoie le code choisi ('' = mode local). */
export function askCampaign(fromBadge = false) {
  return new Promise(resolve => {
    const current = getCampaign() || '';
    const dialog = document.createElement('dialog');
    dialog.className = 'sync-dialog';
    dialog.innerHTML = `<form method="dialog">
      <h2>Campagne partagée</h2>
      <p>Saisissez le même code de campagne sur tous les appareils de la table (MJ et joueurs) :
      fiches, connaissances, PNJ et plateaux seront synchronisés en direct.</p>
      <label>Code de campagne
        <input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false"
          minlength="4" maxlength="24" placeholder="EX. NIGHTCITY-2045" value="${current.replace(/"/g, '')}">
      </label>
      <small>4 à 24 caractères : lettres, chiffres, tirets. Il sert de mot de passe partagé.</small>
      <p class="sync-error" hidden>Code invalide.</p>
      <div class="sync-actions">
        <button value="join" class="primary">Rejoindre</button>
        <button value="local" formnovalidate>${current ? 'Quitter la campagne' : 'Continuer sans synchro'}</button>
        ${fromBadge ? '<button value="cancel" formnovalidate>Annuler</button>' : ''}
      </div>
    </form>`;
    document.body.append(dialog);
    const input = dialog.querySelector('input');
    const error = dialog.querySelector('.sync-error');
    dialog.addEventListener('cancel', event => {
      if (!fromBadge) event.preventDefault();
    });
    dialog.querySelector('form').addEventListener('submit', event => {
      const action = event.submitter?.value;
      if (action === 'join') {
        const code = normalizeCampaignCode(input.value);
        if (!code) {
          event.preventDefault();
          error.hidden = false;
          return;
        }
        finish(code);
      } else if (action === 'local') {
        finish('');
      } else {
        finish(undefined);
      }
    });
    function finish(code) {
      dialog.close();
      setTimeout(() => dialog.remove());
      if (code === undefined) return resolve(current);
      nativeSet.call(localStorage, CAMPAIGN_KEY, code);
      // Depuis le badge, un changement de campagne recharge l'application proprement.
      if (fromBadge && code !== current) location.reload();
      resolve(code);
    }
    dialog.showModal();
    input.focus();
  });
}

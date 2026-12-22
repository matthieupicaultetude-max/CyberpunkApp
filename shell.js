// Cadre de l'app : barre du haut, menu principal (bas sur mobile, gauche sur ordinateur)
// et sous-menus par section.
import './shell.css';

export const NAV = {
  player: [
    { id: 'perso', icon: '◎', label: 'Perso', tabs: [['sheet', 'Fiche'], ['create', 'Création'], ['relations', 'Contacts'], ['dashboard', 'Dossier']] },
    { id: 'jets', icon: '⚄', label: 'Table', tabs: [['rolls', 'Jets'], ['battlemap', 'Battlemap']] },
    { id: 'ville', icon: '⌖', label: 'Ville', tabs: [['map', 'Carte'], ['plateau', 'Lieux'], ['market', 'Market'], ['glossary', 'Corpos']] },
    { id: 'regles', icon: '§', label: 'Règles', tabs: [['rules', 'Règles']] },
  ],
  mj: [
    { id: 'scenario', icon: '▤', label: 'Scénario', tabs: [['scenario', 'Scénario']] },
    { id: 'table', icon: '⚄', label: 'Table', tabs: [['rolls', 'Jets'], ['battlemap', 'Battlemap'], ['ambiance', 'Ambiance'], ['sheets', 'Fiches']] },
    { id: 'ville', icon: '⌖', label: 'Ville', tabs: [['plateau', 'Lieux'], ['map', 'Carte'], ['market', 'Market'], ['glossary', 'Corpos']] },
    { id: 'pnj', icon: '☰', label: 'PNJ', tabs: [['bestiary', 'Bestiaire'], ['npcs', 'Contacts']] },
    { id: 'regles', icon: '§', label: 'Règles', tabs: [['rules', 'Règles']] },
  ],
};

const navFor = profile => (profile === 'mj' ? NAV.mj : NAV.player);

/** Section qui contient l'onglet (ou la première). */
export function sectionOf(profile, tab) {
  const nav = navFor(profile);
  return nav.find(s => s.tabs.some(([id]) => id === tab)) || nav[0];
}

export const defaultTab = profile => (profile === 'mj' ? 'rolls' : navFor(profile)[0].tabs[0][0]);

// Dernier sous-onglet ouvert dans chaque section, pour y revenir directement.
const lastTab = {};

/** Onglet à ouvrir quand on touche une section du menu principal. */
export function tabForSection(profile, sectionId) {
  const section = navFor(profile).find(s => s.id === sectionId) || navFor(profile)[0];
  const remembered = lastTab[profile + ':' + section.id];
  return section.tabs.some(([id]) => id === remembered) ? remembered : section.tabs[0][0];
}

export function rememberTab(profile, tab) {
  lastTab[profile + ':' + sectionOf(profile, tab).id] = tab;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * Cadre complet. `who` = { code, name } ; `content` = HTML de l'onglet.
 */
export function shellView({ profile, tab, who, content, notice = '', logo }) {
  const section = sectionOf(profile, tab);
  const nav = navFor(profile);
  const subtabs =
    section.tabs.length > 1
      ? `<div class="sh-subtabs" role="tablist">${section.tabs
          .map(([id, label]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === tab}" class="${id === tab ? 'is-on' : ''}">${label}</button>`)
          .join('')}</div>`
      : '';
  return `<div class="sh ${profile === 'mj' ? 'sh-mj' : ''}">
    <div class="sh-top">
      <button type="button" class="sh-brand" data-home aria-label="Accueil"><img src="${logo}" alt="FIA"></button>
      <strong class="sh-title">${section.label}</strong>
      <span class="sh-sync" data-sync-slot></span>
      <button type="button" class="sh-who" data-logout title="Changer de profil"><b>${esc(who.code)}</b>${who.name ? `<span>${esc(who.name)}</span>` : ''}<i aria-hidden="true">⏏</i></button>
    </div>
    <div class="sh-nav" role="navigation">${nav
      .map(s => `<button type="button" data-section="${s.id}" class="${s.id === section.id ? 'is-on' : ''}"><span aria-hidden="true">${s.icon}</span>${s.label}</button>`)
      .join('')}</div>
    <div class="sh-main">${subtabs}${notice ? `<div class="notice">${esc(notice)}</div>` : ''}<div class="sh-page" data-page="${tab}">${content}</div></div>
  </div>`;
}

/** Remet le badge de synchro dans la barre du haut après un rendu. */
export function placeSyncBadge(badge) {
  const slot = document.querySelector('[data-sync-slot]');
  const current = badge || document.querySelector('#fia-sync-badge');
  if (slot && current) slot.append(current);
}

/**
 * Branche le menu principal, les sous-onglets, l'accueil et la déconnexion.
 * `go(tab)` change d'onglet ; `logout()` revient au choix du profil.
 */
export function bindShell(profile, { go, logout }) {
  document.querySelectorAll('.sh-nav [data-section]').forEach(b => (b.onclick = () => go(tabForSection(profile, b.dataset.section))));
  document.querySelectorAll('.sh-subtabs [data-tab]').forEach(b => (b.onclick = () => go(b.dataset.tab)));
  document.querySelector('.sh [data-home]')?.addEventListener('click', () => go(defaultTab(profile)));
  document.querySelector('.sh [data-logout]')?.addEventListener('click', logout);
}

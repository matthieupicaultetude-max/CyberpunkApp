// Onglet MJ « Bestiaire » : fiches de PNJ illustrées et rencontres prêtes à poser sur la battlemap.
import './bestiary.css';
import { brawlDamage } from '../roll-model.js';
import { BESTIARY, CATEGORIES, ENCOUNTERS, SOURCES, TIERS, bestiaryById, countFor, countLabel, encounterById, encounterRoster } from './data.js';
import { deployNPCs } from './deploy.js';
import { wikiFilePage } from './images.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// État d'affichage propre à l'appareil.
const ui = { mode: 'npc', q: '', cat: '', tier: '', open: '', qty: 1, players: 2, hidden: true, flash: '' };

const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const catOf = id => CATEGORIES.find(c => c.id === id);
const tierClass = t => `t-${fold(t).replace(/[^a-z]/g, '')}`;

function picture(p, cls = '') {
  if (!p.image) return `<div class="bx-pic bx-none ${cls}"><span>${esc(catOf(p.cat)?.icon || '?')}</span></div>`;
  return `<div class="bx-pic ${cls}"><img src="${esc(p.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('bx-none');this.remove()"></div>`;
}

function matches(p) {
  if (ui.cat && p.cat !== ui.cat) return false;
  if (ui.tier && p.tier !== ui.tier) return false;
  if (!ui.q) return true;
  const q = fold(ui.q);
  return [p.name, p.desc, p.gear, catOf(p.cat)?.label, p.tier].some(x => fold(x || '').includes(q));
}

function card(p) {
  return `<button type="button" class="bx-card" data-bx-open="${p.id}">
    ${picture(p)}
    <span class="bx-tier ${tierClass(p.tier)}">${esc(p.tier)}</span>
    <span class="bx-card-txt"><b>${esc(p.name)}</b><small>PV ${p.hp} · PA ${p.sph ?? p.sp}/${p.sp} · ${p.weapons.length ? esc(p.weapons[0].name) : 'Mains nues'}</small></span>
  </button>`;
}

function detail(p) {
  const brawl = { name: 'Mains nues', damage: brawlDamage(p.body), base: p.brawl };
  const weapons = [...p.weapons, brawl];
  const stat = (k, v) => `<span><small>${k}</small>${v}</span>`;
  return `<div class="bx-detail" role="dialog" aria-label="${esc(p.name)}">
    <div class="bx-detail-box">
      <button type="button" class="bx-close" data-bx-close aria-label="Fermer">×</button>
      <div class="bx-hero">${picture(p, 'big')}
        <div class="bx-hero-txt">
          <span class="bx-tier ${tierClass(p.tier)}">${esc(p.tier)}</span>
          <h2>${esc(p.name)}</h2>
          <small>${esc(catOf(p.cat)?.icon)} ${esc(catOf(p.cat)?.label)}</small>
          <p>${esc(p.desc)}</p>
        </div>
      </div>
      <div class="bx-stats">
        ${stat('PV', p.hp)}${stat('PA tête / corps', `${p.sph ?? p.sp} / ${p.sp}`)}${stat('MOVE', `${p.move} · ${p.move * 2} m`)}
        ${stat('REF', p.ref)}${stat('DEX', p.dex)}${stat('CORPS', p.body)}
        ${stat('Esquive', p.evasion)}${stat('Athlétisme', p.athletics)}${stat('Résistance', p.resist)}
      </div>
      <table class="bx-weapons"><thead><tr><th>Arme</th><th>Dégâts</th><th>Base</th></tr></thead><tbody>
        ${weapons.map(x => `<tr><td>${esc(x.name)}</td><td>${esc(x.damage)}</td><td>${x.base}${x.autofire ? ` <small>· auto ${x.autofire}</small>` : ''}</td></tr>`).join('')}
      </tbody></table>
      ${p.cyber?.length ? `<p class="bx-line"><b>⚙</b> ${p.cyber.map(esc).join(' · ')}</p>` : ''}
      <p class="bx-line"><b>Équipement</b> ${esc(p.gear)}</p>
      <p class="bx-line"><b>Tactique</b> ${esc(p.tactics)}</p>
      <p class="bx-src">Source : ${esc(SOURCES[p.source])}${p.estimated ? ' · certaines bases d’attaque estimées' : ''}${p.img ? ` · <a href="${esc(wikiFilePage(p.img))}" target="_blank" rel="noopener noreferrer">illustration Cyberpunk Wiki ↗</a>` : ''}</p>
      <div class="bx-deploy">
        <span class="bx-step"><button type="button" data-bx-qty="-1" aria-label="Moins">−</button><b>${ui.qty}</b><button type="button" data-bx-qty="1" aria-label="Plus">+</button></span>
        <button type="button" class="bx-go" data-bx-deploy="${p.id}">Poser sur la battlemap</button>
      </div>
      ${hiddenToggle()}
    </div>
  </div>`;
}

const hiddenToggle = () =>
  `<label class="bx-hide"><input type="checkbox" data-bx-hidden ${ui.hidden ? 'checked' : ''}> Jetons cachés aux joueurs (à révéler sur la battlemap)</label>`;

function npcList() {
  const list = BESTIARY.filter(matches);
  const chips = [['', 'Tous'], ...CATEGORIES.map(c => [c.id, `${c.icon} ${c.label}`])]
    .map(([id, label]) => `<button type="button" data-bx-cat="${id}" class="${ui.cat === id ? 'is-on' : ''}">${esc(label)}</button>`)
    .join('');
  const tiers = ['', ...TIERS].map(t => `<button type="button" data-bx-tier="${t}" class="${ui.tier === t ? 'is-on' : ''}">${t || 'Tout niveau'}</button>`).join('');
  return `<input type="search" class="bx-search" data-bx-q placeholder="Rechercher : Maelstrom, sniper, Trauma…" value="${esc(ui.q)}">
    <div class="bx-chips">${chips}</div>
    <div class="bx-chips small">${tiers}</div>
    <div class="bx-grid">${list.map(card).join('') || '<p class="bx-empty">Aucun PNJ ne correspond.</p>'}</div>`;
}

function encounterCard(e) {
  const roster = encounterRoster(e, ui.players);
  const members = e.members
    .map(m => {
      const p = bestiaryById(m.id);
      return p ? `<button type="button" class="bx-member" data-bx-open="${p.id}">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<span>${esc(p.name)} <small>${countLabel(m.n)} → ${countFor(m.n, ui.players)}</small></span></button>` : '';
    })
    .join('');
  return `<article class="bx-enc">
    <div class="bx-enc-head"><span class="bx-when">${esc(e.when)}${e.d100 ? ` · ${e.d100}` : ''}</span><b>${esc(e.name)}</b></div>
    <p>${esc(e.text)}</p>
    <div class="bx-members">${members}</div>
    <div class="bx-enc-foot"><small>${esc(SOURCES[e.source])}</small><button type="button" class="bx-go" data-bx-encounter="${e.id}">Déployer ${roster.length} PNJ</button></div>
  </article>`;
}

function encounterList() {
  const groups = [...new Set(ENCOUNTERS.map(e => e.when))];
  return `<div class="bx-players"><span>Joueurs à la table</span><span class="bx-step"><button type="button" data-bx-players="-1" aria-label="Moins">−</button><b>${ui.players}</b><button type="button" data-bx-players="1" aria-label="Plus">+</button></span></div>
    ${hiddenToggle()}
    ${groups.map(g => `<h3>${esc(g === 'Jour' ? 'Rencontres de jour (d100, p. 417)' : g === 'Soir' ? 'Rencontres du soir (d100, p. 419)' : g)}</h3><div class="bx-encs">${ENCOUNTERS.filter(e => e.when === g).map(encounterCard).join('')}</div>`).join('')}`;
}

function bestiaryHtml() {
  const open = ui.open && bestiaryById(ui.open);
  return `<div class="bx-tabs" role="tablist">
      <button type="button" data-bx-mode="npc" class="${ui.mode === 'npc' ? 'is-on' : ''}">PNJ <small>${BESTIARY.length}</small></button>
      <button type="button" data-bx-mode="enc" class="${ui.mode === 'enc' ? 'is-on' : ''}">Rencontres <small>${ENCOUNTERS.length}</small></button>
    </div>
    ${ui.flash ? `<div class="bx-flash">${esc(ui.flash)} <button type="button" class="bx-link" data-bx-map>Ouvrir la battlemap →</button></div>` : ''}
    ${ui.mode === 'npc' ? npcList() : encounterList()}
    ${open ? detail(open) : ''}`;
}

export function bestiaryView() {
  return `<section class="bx" data-bestiary>${bestiaryHtml()}</section>`;
}

export function bindBestiary({ go } = {}) {
  const root = document.querySelector('[data-bestiary]');
  if (!root) return;
  const render = () => {
    const focus = document.activeElement?.matches?.('[data-bx-q]');
    const pos = focus ? document.activeElement.selectionStart : 0;
    root.innerHTML = bestiaryHtml();
    if (focus) {
      const input = root.querySelector('[data-bx-q]');
      input.focus();
      input.setSelectionRange(pos, pos);
    }
  };
  const report = (res, what) => {
    ui.flash = res.added.length
      ? `${res.added.length} ${what} posé${res.added.length > 1 ? 's' : ''} au centre de la battlemap${ui.hidden ? ' (cachés)' : ''}.${res.skipped ? ` ${res.skipped} non posé${res.skipped > 1 ? 's' : ''} : 60 jetons maximum.` : ''}`
      : 'La battlemap est pleine (60 jetons maximum).';
  };
  root.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b || !root.contains(b)) {
      if (event.target.matches('.bx-detail')) {
        ui.open = '';
        render();
      }
      return;
    }
    const ds = b.dataset;
    if (ds.bxMode) Object.assign(ui, { mode: ds.bxMode, flash: '' });
    else if (ds.bxCat !== undefined) ui.cat = ds.bxCat;
    else if (ds.bxTier !== undefined) ui.tier = ds.bxTier;
    else if (ds.bxOpen) Object.assign(ui, { open: ds.bxOpen, qty: 1 });
    else if ('bxClose' in ds) ui.open = '';
    else if (ds.bxQty) ui.qty = Math.min(8, Math.max(1, ui.qty + Number(ds.bxQty)));
    else if (ds.bxPlayers) ui.players = Math.min(8, Math.max(1, ui.players + Number(ds.bxPlayers)));
    else if (ds.bxDeploy) {
      const p = bestiaryById(ds.bxDeploy);
      const roster = Array.from({ length: ui.qty }, (_, i) => ({ id: p.id, label: ui.qty > 1 ? `${p.name} ${i + 1}` : p.name }));
      report(deployNPCs(roster, { hidden: ui.hidden }), p.name);
      ui.open = '';
    } else if (ds.bxEncounter) {
      const e = encounterById(ds.bxEncounter);
      report(deployNPCs(encounterRoster(e, ui.players), { hidden: ui.hidden }), 'PNJ');
    } else if ('bxMap' in ds) {
      ui.flash = '';
      return go?.('battlemap');
    } else return;
    render();
  });
  root.addEventListener('input', event => {
    if (event.target.matches('[data-bx-q]')) {
      ui.q = event.target.value;
      render();
    }
  });
  root.addEventListener('change', event => {
    if (event.target.matches('[data-bx-hidden]')) ui.hidden = event.target.checked;
  });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && ui.open) {
      ui.open = '';
      render();
    }
  });
}

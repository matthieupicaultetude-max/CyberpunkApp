// Onglet Black market : stock du jour du quartier, achat en deux touches, journal pour le MJ.
import './market.css';
import { districts } from '../night-city-data.js';
import { loadSheet, sheetKey } from '../red-sheet.js';
import { normalizeSheet } from '../red-rules.js';
import { CATEGORIES, DISTRICT_MARKETS } from './catalog.js';
import { MARKET_KEY, buy, buysKey, itemById, itemStats, normalizeBuys, normalizeMarket, priceLabel, remainingStock } from './model.js';

const PLAYERS = ['j1', 'j2'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const read = key => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};
const loadMarket = () => normalizeMarket(read(MARKET_KEY));
const loadBuys = player => normalizeBuys(read(buysKey(player)));
const districtName = id => districts.find(d => d.id === id)?.name || id;
const eb = n => `${Number(n).toLocaleString('fr-FR')} eb`;

// État d'affichage propre à l'appareil.
const ui = { cat: '', district: null, confirm: null, flash: '' };

function header(profile, market, district) {
  const isMj = profile === 'mj';
  const sheet = isMj ? null : loadSheet(profile);
  return `<div class="bm-head">
    <div class="bm-where">
      <select data-bm-district aria-label="Quartier">${Object.keys(DISTRICT_MARKETS)
        .map(id => `<option value="${id}" ${id === district ? 'selected' : ''}>${esc(districtName(id))}${id === market.district ? ' ●' : ''}</option>`)
        .join('')}</select>
      <small>${esc(DISTRICT_MARKETS[district].label)} · jour ${market.day}</small>
    </div>
    ${isMj ? `<button type="button" class="bm-day" data-bm-newday>☀ Nouveau jour</button>` : `<div class="bm-wallet"><small>Mes eb</small><strong>${eb(sheet.eurodollars)}</strong></div>`}
  </div>
  ${isMj ? `<p class="bm-hint">${district === market.district ? 'Quartier où se trouve le groupe (● pour les joueurs).' : `<button type="button" class="bm-link" data-bm-setdistrict="${district}">Placer le groupe ici</button>`}</p>` : ''}`;
}

function itemCard(profile, entry, wallet) {
  const { item, qty, left } = entry;
  const isMj = profile === 'mj';
  const poor = !isMj && wallet < item.price;
  const confirming = ui.confirm === item.id;
  const action = isMj
    ? ''
    : left <= 0
      ? '<span class="bm-out">Épuisé</span>'
      : `<button type="button" class="bm-buy ${confirming ? 'confirm' : ''}" data-bm-buy="${item.id}" ${poor ? 'disabled' : ''}>${confirming ? `Payer ${eb(item.price)}` : 'Acheter'}</button>`;
  return `<div class="bm-item ${left <= 0 ? 'gone' : ''}">
    <div class="bm-main">
      <strong>${esc(item.name)}</strong>
      <span>${esc(itemStats(item))}</span>
    </div>
    <div class="bm-side">
      <b class="${poor ? 'poor' : ''}">${eb(item.price)}</b>
      <small>${priceLabel(item.price)} · ${left}/${qty}</small>
      ${action}
    </div>
  </div>`;
}

function logView(market) {
  const rows = PLAYERS.flatMap(p => {
    const buys = loadBuys(p);
    const name = loadSheet(p).handle || p.toUpperCase();
    return buys.day === market.day ? buys.list.map(b => ({ ...b, name })) : [];
  }).sort((a, b) => b.at - a.at);
  return `<section class="bm-log"><h3>Achats du jour ${market.day}</h3>${
    rows.length
      ? rows.map(r => `<div><span>${esc(r.name)}</span><span>${esc(itemById(r.id)?.name || r.id)} <small>${esc(districtName(r.district))}</small></span><b>${eb(r.price)}</b></div>`).join('')
      : '<p class="bm-hint">Aucun achat pour l’instant.</p>'
  }</section>`;
}

function marketHtml(profile) {
  const market = loadMarket();
  const district = ui.district && DISTRICT_MARKETS[ui.district] ? ui.district : market.district;
  const view = { ...market, district };
  const allBuys = PLAYERS.map(loadBuys);
  const stock = remainingStock(view, allBuys);
  const wallet = profile === 'mj' ? Infinity : loadSheet(profile).eurodollars;
  const cats = CATEGORIES.filter(([c]) => stock.some(s => s.item.cat === c));
  const cat = cats.some(([c]) => c === ui.cat) ? ui.cat : '';
  const shown = stock.filter(s => !cat || s.item.cat === cat);
  const groups = cats
    .filter(([c]) => !cat || c === cat)
    .map(([c, label]) => `<section class="bm-group"><h3>${label}</h3>${shown.filter(s => s.item.cat === c).map(s => itemCard(profile, s, wallet)).join('')}</section>`)
    .join('');
  return `${header(profile, market, district)}
  <div class="bm-cats" role="tablist">
    <button type="button" data-bm-cat="" class="${cat ? '' : 'is-on'}">Tout</button>
    ${cats.map(([c, label]) => `<button type="button" data-bm-cat="${c}" class="${c === cat ? 'is-on' : ''}">${label}</button>`).join('')}
  </div>
  ${ui.flash ? `<div class="bm-flash" role="status">${ui.flash}</div>` : ''}
  ${groups || '<p class="bm-hint">Rien à vendre ici aujourd’hui.</p>'}
  ${profile === 'mj' ? logView(market) : ''}`;
}

export function marketView(profile) {
  return `<div class="bm panel" data-market="${profile}">${marketHtml(profile)}</div>`;
}

export function bindMarket(scope = document) {
  const root = scope.querySelector('[data-market]');
  if (!root) return () => {};
  const profile = root.dataset.market;
  const render = () => (root.innerHTML = marketHtml(profile));

  root.addEventListener('change', event => {
    if (!event.target.matches('[data-bm-district]')) return;
    ui.district = event.target.value;
    ui.confirm = null;
    ui.flash = '';
    render();
  });

  root.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b || b.disabled) return;
    const ds = b.dataset;
    if (!('bmBuy' in ds)) ui.confirm = null;
    if ('bmCat' in ds) {
      ui.cat = ds.bmCat;
      ui.flash = '';
      return render();
    }
    if ('bmNewday' in ds) {
      if (!b.classList.contains('warn')) {
        b.classList.add('warn');
        b.textContent = 'Nouveau stock ? Touchez encore';
        return;
      }
      const market = loadMarket();
      localStorage.setItem(MARKET_KEY, JSON.stringify({ ...market, day: market.day + 1 }));
      ui.flash = `Jour ${market.day + 1} : stocks renouvelés dans tous les quartiers.`;
      return render();
    }
    if (ds.bmSetdistrict) {
      localStorage.setItem(MARKET_KEY, JSON.stringify({ ...loadMarket(), district: ds.bmSetdistrict }));
      return render();
    }
    if (ds.bmBuy) {
      if (ui.confirm !== ds.bmBuy) {
        ui.confirm = ds.bmBuy;
        ui.flash = '';
        return render();
      }
      ui.confirm = null;
      const market = loadMarket();
      const view = { ...market, district: ui.district && DISTRICT_MARKETS[ui.district] ? ui.district : market.district };
      const result = buy({ sheet: loadSheet(profile), buys: loadBuys(profile), market: view, allBuys: PLAYERS.map(loadBuys), itemId: ds.bmBuy });
      if (result.error) {
        ui.flash = esc(result.error);
        return render();
      }
      localStorage.setItem(buysKey(profile), JSON.stringify(result.buys));
      localStorage.setItem(sheetKey(profile), JSON.stringify(normalizeSheet(result.sheet)));
      ui.flash = `✓ ${esc(result.item.name)} ajouté à votre fiche · −${eb(result.item.price)}`;
      return render();
    }
  });

  const onStorage = event => {
    if (!root.isConnected) return window.removeEventListener('storage', onStorage);
    if (event.key === MARKET_KEY || event.key?.startsWith('fia-market-buys-') || event.key === sheetKey(profile)) render();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

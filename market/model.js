// Modèle pur du black market : stock du jour par quartier, achats, effet sur la fiche.
// Le stock est tiré d'un générateur déterministe (quartier + jour + graine), donc identique sur tous les
// appareils. Chaque joueur enregistre ses achats sous sa propre clé : pas de conflit de synchro.
import { CATEGORIES, DISTRICT_MARKETS, ITEMS } from './catalog.js';

export const MARKET_KEY = 'fia-market-v1';
export const buysKey = player => `fia-market-buys-${player}`;

export const PRICE_LABELS = [
  [10, 'Bon marché'],
  [20, 'Courant'],
  [50, 'Coûteux'],
  [100, 'Premium'],
  [500, 'Cher'],
  [1000, 'Très cher'],
  [5000, 'Luxe'],
];
export const priceLabel = price => (PRICE_LABELS.findLast(([p]) => price >= p) || PRICE_LABELS[0])[1];

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function rng(seedText) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const die = (random, sides) => 1 + Math.floor(random() * sides);

/** Quantité disponible selon le prix : beaucoup de petits articles, un seul objet de luxe. */
export function quantityFor(price, random) {
  if (price <= 20) return die(random, 6) + 2;
  if (price <= 50) return die(random, 6);
  if (price <= 100) return die(random, 4);
  if (price <= 500) return die(random, 3);
  return 1;
}

/** Nombre de types d'objets par catégorie selon le poids du quartier. */
const COUNT = { 0: [0, 0], 1: [2, 3], 2: [4, 6], 3: [7, 10] };

export function normalizeMarket(input) {
  const day = Math.max(1, Math.trunc(Number(input?.day)) || 1);
  const district = DISTRICT_MARKETS[input?.district] ? input.district : 'watson';
  const seed = String(input?.seed || 'nc').slice(0, 40);
  return { day, district, seed };
}

/** Stock du jour d'un quartier : [{ item, qty }], trié par catégorie puis prix. */
export function dailyStock(district, day, seed = 'nc') {
  const market = DISTRICT_MARKETS[district];
  if (!market) return [];
  const random = rng(`${seed}|${district}|${day}`);
  const stock = [];
  for (const [cat] of CATEGORIES) {
    const pool = ITEMS.filter(i => i.cat === cat);
    const [min, max] = COUNT[market.weights[cat] || 0];
    const count = Math.min(pool.length, min + Math.floor(random() * (max - min + 1)));
    const picked = [...pool];
    for (let i = picked.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [picked[i], picked[j]] = [picked[j], picked[i]];
    }
    for (const item of picked.slice(0, count)) stock.push({ item, qty: quantityFor(item.price, random) });
  }
  const order = Object.fromEntries(CATEGORIES.map(([c], i) => [c, i]));
  return stock.sort((a, b) => order[a.item.cat] - order[b.item.cat] || a.item.price - b.item.price || a.item.name.localeCompare(b.item.name));
}

export function normalizeBuys(input) {
  const list = Array.isArray(input?.list) ? input.list : [];
  return {
    day: Math.max(0, Math.trunc(Number(input?.day)) || 0),
    list: list
      .filter(b => b && typeof b.id === 'string' && typeof b.district === 'string')
      .slice(-200)
      .map(b => ({ id: b.id, district: b.district, price: Math.max(0, Number(b.price) || 0), at: Number(b.at) || 0 })),
  };
}

/** Achats du jour (tous joueurs) pour un quartier : { itemId: nombre }. */
export function soldToday(allBuys, market) {
  const sold = {};
  for (const buys of allBuys) {
    if (buys.day !== market.day) continue;
    for (const b of buys.list) if (b.district === market.district) sold[b.id] = (sold[b.id] || 0) + 1;
  }
  return sold;
}

/** Stock restant : [{ item, qty, left }]. */
export function remainingStock(market, allBuys) {
  const sold = soldToday(allBuys, market);
  return dailyStock(market.district, market.day, market.seed).map(s => ({ ...s, left: Math.max(0, s.qty - (sold[s.item.id] || 0)) }));
}

/** Achète un objet : renvoie { sheet, buys } mis à jour, ou { error }. */
export function buy({ sheet, buys, market, allBuys, itemId, now = Date.now() }) {
  const entry = remainingStock(market, allBuys).find(s => s.item.id === itemId);
  if (!entry) return { error: 'Pas disponible dans ce quartier aujourd’hui.' };
  if (entry.left <= 0) return { error: 'Épuisé pour aujourd’hui.' };
  const { item } = entry;
  if ((sheet.eurodollars || 0) < item.price) return { error: 'Pas assez d’eurodollars.' };
  const next = structuredClone(sheet);
  next.eurodollars -= item.price;
  const stack = item.weapon?.kind === 'thrown' && next.weapons.find(w => w.kind === 'thrown' && w.grenade === item.weapon.grenade);
  if (stack) {
    stack.qty = Math.min(20, (stack.qty || 0) + 1);
  } else if (item.weapon?.kind === 'thrown') {
    next.weapons.push({ name: item.name, kind: 'thrown', grenade: item.weapon.grenade, damage: item.weapon.damage, rof: '1', qty: 1, notes: '' });
  } else if (item.weapon) {
    next.weapons.push({ name: item.name, kind: item.weapon.kind, damage: item.weapon.damage, rof: item.weapon.rof, ammo: '', notes: item.note || '' });
  } else if (item.cat === 'cyber') {
    next.cyberware.push({ name: item.name, humanityLoss: item.hum, notes: item.note || '' });
    next.humanity = Math.max(0, (next.humanity ?? 0) - item.hum);
  } else {
    const label = item.sp ? `${item.name} (PA ${item.sp})` : item.name;
    next.gear = [next.gear, label].filter(Boolean).join('\n');
  }
  const current = buys.day === market.day ? buys.list : [];
  const nextBuys = { day: market.day, list: [...current, { id: item.id, district: market.district, price: item.price, at: now }] };
  return { sheet: next, buys: nextBuys, item };
}

export const itemById = id => ITEMS.find(i => i.id === id);

/** Ligne de caractéristiques courte pour l'affichage. */
export function itemStats(item) {
  if (item.weapon) return [`${item.weapon.damage}`, `CdT ${item.weapon.rof}`, item.note].filter(Boolean).join(' · ');
  if (item.sp) return [`PA ${item.sp}`, item.note].filter(Boolean).join(' · ');
  if (item.cat === 'cyber') return [item.hum ? `Humanité −${item.hum}` : 'Sans perte d’Humanité', item.note].filter(Boolean).join(' · ');
  return item.note || '';
}

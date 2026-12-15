import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSheet } from '../red-rules.js';
import { CATEGORIES, DISTRICT_MARKETS, ITEMS } from '../market/catalog.js';
import { buy, dailyStock, normalizeBuys, normalizeMarket, remainingStock } from '../market/model.js';
import { districts } from '../night-city-data.js';
import { WEAPON_KIND_IDS } from '../red-rules.js';

test('catalogue cohérent', () => {
  const ids = new Set();
  for (const item of ITEMS) {
    assert.ok(!ids.has(item.id), item.id);
    ids.add(item.id);
    assert.ok(CATEGORIES.some(([c]) => c === item.cat), item.id);
    assert.ok(item.price > 0, item.id);
    if (item.weapon) assert.ok(WEAPON_KIND_IDS.includes(item.weapon.kind), item.id);
  }
  for (const d of districts) assert.ok(DISTRICT_MARKETS[d.id], d.id);
});

test('stock reproductible, différent selon le jour et le quartier', () => {
  const a = dailyStock('watson', 1).map(s => s.item.id + s.qty).join();
  assert.equal(a, dailyStock('watson', 1).map(s => s.item.id + s.qty).join());
  assert.notEqual(a, dailyStock('watson', 2).map(s => s.item.id + s.qty).join());
  assert.notEqual(a, dailyStock('badlands', 1).map(s => s.item.id + s.qty).join());
  assert.ok(!dailyStock('santo-domingo', 3).some(s => s.item.cat === 'mode'));
  assert.ok(!dailyStock('westbrook', 3).some(s => s.item.cat === 'survie'));
  for (const s of dailyStock('heywood', 5)) assert.ok(s.qty >= 1);
});

test('achat : eb débités, fiche remplie, stock décrémenté, limite du jour', () => {
  const market = normalizeMarket({ day: 4, district: 'badlands' });
  const stock = dailyStock('badlands', 4);
  const entry = stock.find(s => s.item.weapon) || stock[0];
  let sheet = normalizeSheet({ eurodollars: 100000 });
  let buys = normalizeBuys(null);
  const other = normalizeBuys(null);
  for (let i = 0; i < entry.qty; i++) {
    const r = buy({ sheet, buys, market, allBuys: [buys, other], itemId: entry.item.id });
    assert.ok(!r.error, r.error);
    sheet = r.sheet;
    buys = r.buys;
  }
  assert.equal(sheet.eurodollars, 100000 - entry.item.price * entry.qty);
  if (entry.item.weapon) assert.equal(sheet.weapons.length, entry.item.weapon.kind === 'thrown' ? 1 : entry.qty);
  assert.equal(remainingStock(market, [buys, other]).find(s => s.item.id === entry.item.id).left, 0);
  assert.match(buy({ sheet, buys, market, allBuys: [buys, other], itemId: entry.item.id }).error, /Épuisé/);
  const tomorrow = { ...market, day: 5 };
  assert.ok(remainingStock(tomorrow, [buys]).every(s => s.left === s.qty));
});

test('cyberware : perte d’Humanité appliquée ; argent insuffisant refusé', () => {
  let day = 1;
  let entry;
  while (!(entry = dailyStock('watson', day).find(s => s.item.cat === 'cyber' && s.item.hum > 0))) day++;
  const market = normalizeMarket({ day, district: 'watson' });
  const sheet = normalizeSheet({ eurodollars: entry.item.price, stats: { EMP: 6 } });
  const r = buy({ sheet, buys: normalizeBuys(null), market, allBuys: [], itemId: entry.item.id });
  assert.equal(r.sheet.humanity, 60 - entry.item.hum);
  assert.equal(r.sheet.cyberware[0].humanityLoss, entry.item.hum);
  assert.equal(r.sheet.eurodollars, 0);
  const poor = buy({ sheet: r.sheet, buys: r.buys, market, allBuys: [r.buys], itemId: dailyStock('watson', day)[0].item.id });
  assert.ok(poor.error);
});

test('grenades achetées : ajoutées aux armes et empilées par type', () => {
  const allBuys = [];
  let sheet = normalizeSheet({ eurodollars: 1000, weapons: [{ name: 'Grenade fumigène', kind: 'thrown', grenade: 'smoke', qty: 1 }] });
  const stock = [...Array(60)].map((_, d) => normalizeMarket({ day: d, district: 'heywood' })).find(m => dailyStock(m.district, m.day).some(s => s.item.id === 'smoke'));
  const r = buy({ sheet, buys: normalizeBuys(null), market: stock, allBuys, itemId: 'smoke' });
  assert.ok(!r.error, r.error);
  assert.equal(r.sheet.weapons.length, 1);
  assert.equal(r.sheet.weapons[0].qty, 2);
  sheet = normalizeSheet(r.sheet);
  assert.equal(sheet.weapons[0].qty, 2);
});

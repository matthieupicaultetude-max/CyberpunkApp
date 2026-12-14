import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySheet, normalizeSheet, maxHp } from '../red-rules.js';
import { buildCheck, resolveCheck, rollDamage, rangeDv, weaponKind, parseDamage, formula, brawlDamage } from '../roll-model.js';

const seq = values => { let i = 0; return () => values[i++ % values.length]; };
const die = n => (n - 1) / 10 + 0.01; // valeur random() qui donne n sur 1d10
const d6 = n => (n - 1) / 6 + 0.01;

function sheet() {
  const s = normalizeSheet(emptySheet());
  s.stats.DEX = 6; s.stats.REF = 7; s.stats.BODY = 6; s.stats.COOL = 5;
  s.skills.athletics = 4; s.skills.handgun = 5; s.skills.autofire = 3; s.skills.evasion = 2;
  s.hp = maxHp(s.stats); s.luck = 3;
  s.weapons = [{ name: 'Militech M-10', damage: '2d6', kind: 'handgun' }, { name: 'Fusil', damage: '5d6', kind: 'assault' }];
  return normalizeSheet(s);
}

test('jet de compétence = carac + compétence', () => {
  const c = buildCheck(sheet(), { type: 'skill', id: 'athletics' });
  assert.equal(c.base, 10);
  assert.match(formula(c), /6.*4/);
});

test('malus de blessure, tir visé, chance plafonnée', () => {
  const s = sheet();
  s.hp = Math.floor(maxHp(s.stats) / 2) - 1; // gravement blessé
  const c = buildCheck(s, { type: 'attack', weapon: 0 }, { aimed: true, luck: 9, complementary: true });
  // REF 7 + Armes de poing 5 − 2 − 8 + 1 + 3 (chance plafonnée à 3)
  assert.equal(c.base, 6);
  assert.equal(c.luck, 3);
});

test('tir automatique : compétence dédiée, pas de tir visé', () => {
  const c = buildCheck(sheet(), { type: 'attack', weapon: 1, mode: 'autofire' }, { aimed: true });
  assert.equal(c.base, 10);
  assert.equal(c.mods.length, 0);
});

test('critiques sur le d10 et égalité au défenseur', () => {
  const c = { type: 'skill', base: 5, parts: [], mods: [] };
  assert.deepEqual([resolveCheck(c, 13, seq([die(10), die(4)])).total, resolveCheck(c, 13, seq([die(10), die(4)])).critical], [19, 'success']);
  assert.equal(resolveCheck(c, 13, seq([die(1), die(3)])).total, 3);
  assert.equal(resolveCheck(c, 13, seq([die(8)])).success, false); // 13 contre 13
  assert.equal(resolveCheck(c, 12, seq([die(8)])).success, true);
});

test('sauvegarde contre la mort : sous le CORPS, 10 rate toujours', () => {
  const c = buildCheck(sheet(), { type: 'deathsave' });
  assert.equal(resolveCheck(c, 0, seq([die(6)])).success, true);
  assert.equal(resolveCheck(c, 1, seq([die(6)])).success, false);
  assert.equal(resolveCheck({ ...c, target: 12 }, 0, seq([die(10)])).success, false);
});

test('DD de portée selon le type d’arme', () => {
  assert.equal(typeof rangeDv(weaponKind('handgun'), 0), 'number');
  assert.equal(rangeDv(weaponKind('melee'), 0), null);
  assert.equal(typeof rangeDv(weaponKind('assault'), 1, 'autofire'), 'number');
});

test('dégâts, blessure critique et tir automatique', () => {
  const s = sheet();
  const single = buildCheck(s, { type: 'attack', weapon: 0 });
  const dmg = rollDamage(single, { margin: 3 }, s, seq([d6(6), d6(6)]));
  assert.equal(dmg.total, 12);
  assert.equal(dmg.critical, true);
  const auto = buildCheck(s, { type: 'attack', weapon: 1, mode: 'autofire' });
  const af = rollDamage(auto, { margin: 9 }, s, seq([d6(2), d6(3)]));
  assert.equal(af.total, 5 * 4); // multiplicateur plafonné à 4 pour un fusil d'assaut
});

test('formules de dégâts', () => {
  assert.deepEqual(parseDamage('3d6+2'), { count: 3, sides: 6, bonus: 2 });
  assert.equal(parseDamage('n/a'), null);
  assert.equal(typeof brawlDamage(6), 'string');
});

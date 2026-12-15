import test from 'node:test';
import assert from 'node:assert/strict';
import { endTurn, holdTriggers, normalizeCombat, run, spendAction, spendMove, startCombat, currentId } from '../battle/turn.js';

const seq = values => { let i = 0; return () => values[i++ % values.length]; };
const fighters = {
  a: { id: 'a', ref: 8, move: 5, hp: 40 },
  b: { id: 'b', ref: 6, move: 4, hp: 20 },
  c: { id: 'c', ref: 5, move: 3, hp: 0 },
};

test('lancer le combat : ordre et premier tour', () => {
  const s = startCombat(Object.values(fighters), seq([0.45]));
  assert.equal(s.active, true);
  assert.deepEqual(s.order.map(e => e.id), ['a', 'b', 'c']);
  assert.deepEqual(s.turn, { id: 'a', moveLeft: 5, action: 1, ran: false, attacks: 0 });
});

test('mouvement, course, action', () => {
  let s = startCombat(Object.values(fighters), seq([0.45]));
  const m = spendMove(s, 3);
  assert.equal(m.ok, true);
  assert.equal(m.state.turn.moveLeft, 2);
  assert.equal(spendMove(m.state, 3).ok, false);
  s = run(m.state, 5);
  assert.deepEqual([s.turn.moveLeft, s.turn.action, s.turn.ran], [7, 0, true]);
  assert.equal(spendAction(s).ok, false);
});

test('fin du tour : posture, suivant debout, nouveau round', () => {
  let s = startCombat(Object.values(fighters), seq([0.45]));
  s = endTurn(s, fighters, { kind: 'hold', weapon: 1 });
  assert.equal(currentId(s), 'b');
  assert.deepEqual(s.stances.a, { kind: 'hold', weapon: 1 });
  s = endTurn(s, fighters, { kind: 'cover' });
  assert.equal(currentId(s), 'a');
  assert.equal(s.round, 2);
  assert.equal(s.stances.a, undefined);
  assert.deepEqual(s.stances.b, { kind: 'cover' });
});

test('tenir une ligne demande une action', () => {
  let s = startCombat(Object.values(fighters), seq([0.45]));
  s = spendAction(s).state;
  s = endTurn(s, fighters, { kind: 'hold', weapon: 0 });
  assert.equal(s.stances.a, undefined);
});

test('normalisation', () => {
  const s = normalizeCombat({ active: true, order: [{ id: 'x', init: 12, ref: 6 }], stances: { x: { kind: 'hold', weapon: 2 }, y: { kind: 'cover' }, x2: { kind: 'zz' } }, turn: { id: 'x', moveLeft: 4, action: 1 } });
  assert.deepEqual(s.stances, { x: { kind: 'hold', weapon: 2 } });
  assert.equal(normalizeCombat({ active: true, order: [] }).active, false);
});

test('ligne tenue traversée, sauf derrière un décor', () => {
  const gun = { name: 'Pistolet', kind: 'handgun', damage: '3d6', base: 12 };
  const holder = { id: 'n1', col: 10, row: 0, fighter: { hp: 20, weapons: [gun] } };
  const mover = { id: 'j1', player: 'j1', col: 0, row: 5, fighter: { hp: 30, evasion: 6, ref: 6 } };
  const state = { stances: { n1: { kind: 'hold', weapon: 0 } } };
  const t = holdTriggers(state, [holder, mover], mover, { col: 4, row: 5 }, []);
  assert.equal(t.length, 1);
  assert.equal(t[0].holder, 'n1');
  const wall = [0, 1, 2, 3, 4, 5, 6].map(r => ({ id: `w${r}`, type: 'steel-thick', col: 8, row: r, hp: 50 }));
  assert.equal(holdTriggers(state, [holder, mover], mover, { col: 4, row: 5 }, wall).length, 0);
  // un allié ne déclenche pas
  assert.equal(holdTriggers(state, [holder, { ...mover, player: undefined }], { ...mover, player: undefined }, { col: 4, row: 5 }, []).length, 0);
});

test('Kerenzikov, Sandevistan, feu, fumée', async () => {
  const { boost, ignite, extinguish, addSmoke, inSmoke } = await import('../battle/turn.js');
  const fs = { a: { id: 'a', ref: 6, move: 4, hp: 20, initBonus: 2 }, b: { id: 'b', ref: 7, move: 4, hp: 20 } };
  let s = startCombat(Object.values(fs), seq([0.45]));
  assert.deepEqual(s.order.map(e => [e.id, e.init]), [['a', 13], ['b', 12]]);
  s = endTurn(s, fs); // tour de b
  s = boost(s, 'b');
  assert.deepEqual(s.order.map(e => [e.id, e.init]), [['b', 15], ['a', 13]]);
  assert.equal(currentId(s), 'b');
  assert.equal(boost(s, 'b').order[0].init, 15);
  s = ignite(s, 'a');
  assert.equal(normalizeCombat(s).burning.a, true);
  assert.equal(extinguish(s, 'a').burning.a, undefined);
  s = addSmoke(s, { col: 5, row: 5 });
  assert.ok(inSmoke(s, { col: 7, row: 6 }));
  assert.ok(!inSmoke(s, { col: 8, row: 6 }));
  assert.equal(normalizeCombat(s).smoke.length, 1);
});

test('états : inconscient passe son tour, assourdi ralenti, aveuglé expire après 1 minute', async () => {
  const { addCondition, removeCondition, hasCondition, wake, conditionsOf } = await import('../battle/turn.js');
  const fs = { a: { id: 'a', ref: 8, move: 5, hp: 40 }, b: { id: 'b', ref: 6, move: 4, hp: 20 }, d: { id: 'd', ref: 5, move: 4, hp: 20 } };
  // Hors combat : sans fin, gardé au lancement du combat ; un inconscient premier de l'ordre est sauté.
  let s = addCondition(normalizeCombat({}), 'a', 'asleep');
  assert.equal(s.conditions.a.asleep, 0);
  s = startCombat(Object.values(fs), seq([0.45]), normalizeCombat(s).conditions);
  assert.equal(currentId(s), 'b');
  assert.equal(s.conditions.a.asleep, 21);
  // Blessé : réveillé.
  assert.equal(hasCondition(wake(s, 'a'), 'a', 'asleep'), false);
  // Assourdi : plus de 4 m à pied → pas de mouvement au tour suivant.
  s = addCondition(s, 'b', 'deaf');
  s = spendMove(s, 3).state;
  s = endTurn(s, fs); // d
  s = endTurn(s, fs); // a dort → b
  assert.equal(currentId(s), 'b');
  assert.equal(s.turn.moveLeft, 0);
  assert.equal(s.turn.slowed, true);
  s = endTurn(s, fs);
  s = endTurn(s, fs);
  assert.equal(s.turn.moveLeft, 4); // n'a pas bougé : mouvement normal
  // Aveuglé : 20 rounds.
  s = addCondition(s, 'd', 'blind');
  const until = s.conditions.d.blind;
  assert.equal(until, s.round + 20);
  for (let i = 0; i < 100 && s.round <= until; i++) s = endTurn(s, fs);
  assert.deepEqual(conditionsOf(s, 'd'), []);
  assert.equal(hasCondition(removeCondition(addCondition(s, 'd', 'deaf'), 'd', 'deaf'), 'd', 'deaf'), false);
  assert.deepEqual(normalizeCombat({ conditions: { x: { blind: 0, foo: 3 }, 'bad id!': { blind: 1 } } }).conditions, { x: { blind: 0 } });
});

test('CdT 2 : deux attaques simples par action, les autres prennent toute l’action', async () => {
  const { canAttack, spendAttack } = await import('../battle/turn.js');
  const { quickAttack, rofOf, fromSheet } = await import('../battle/combat.js');
  const { normalizeSheet } = await import('../red-rules.js');
  assert.equal(rofOf({ name: 'Pistolet lourd', kind: 'handgun' }), 2);
  assert.equal(rofOf({ name: 'Pistolet très lourd', kind: 'handgun' }), 1);
  assert.equal(rofOf({ name: 'Machette', kind: 'melee' }), 2);
  assert.equal(rofOf({ name: 'Fusil', kind: 'assault', rof: '1' }), 1);
  assert.equal(rofOf({ name: 'Arme', kind: 'sniper', rof: '2' }), 2);
  const pistol = { name: 'Pistolet lourd', kind: 'handgun', rof: 2 };
  assert.equal(quickAttack(pistol, 'single'), true);
  assert.equal(quickAttack(pistol, 'aim-head'), false);
  assert.equal(quickAttack({ ...pistol, explosive: true }), false);
  let s = startCombat(Object.values(fighters), seq([0.45]));
  let r = spendAttack(s, true);
  assert.deepEqual([r.state.turn.action, r.state.turn.attacks], [0, 1]);
  assert.equal(canAttack(r.state, true), true);
  assert.equal(canAttack(r.state, false), false); // pas de tir visé / CdT 1 en 2ᵉ attaque
  r = spendAttack(r.state, true);
  assert.equal(canAttack(r.state, true), false);
  r = spendAttack(s, false);
  assert.equal(canAttack(r.state, true), false); // CdT 1 : toute l'action
  const f = fromSheet('j1', normalizeSheet({ weapons: [{ name: 'Pistolet lourd', kind: 'handgun', rof: '2' }, { name: 'Fusil d’assaut', kind: 'assault', rof: '1' }] }), '#fff');
  assert.deepEqual(f.weapons.map(w => w.rof), [2, 1, 2]); // + mains nues
});

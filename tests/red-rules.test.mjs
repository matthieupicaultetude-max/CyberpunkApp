import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, maxHp, derived, emptySheet, normalizeSheet, rollCheck, skillBase, woundState } from '../red-rules.js';

test('PV max = 10 + 5 × ceil((CORPS + VOLONTÉ) / 2)', () => {
  assert.equal(maxHp({ BODY: 6, WILL: 5 }), 40);
  assert.equal(maxHp({ BODY: 8, WILL: 8 }), 50);
  assert.equal(maxHp({ BODY: 2, WILL: 3 }), 25);
});

test('dérivés : seuil grave, sauvegarde, Humanité', () => {
  const s = normalizeSheet({ stats: { BODY: 6, WILL: 5, EMP: 6 }, humanity: 47, cyberware: [{ name: 'Kiroshi', humanityLoss: 7 }] });
  const d = derived(s);
  assert.equal(d.maxHp, 40);
  assert.equal(d.seriouslyWounded, 20);
  assert.equal(d.deathSave, 6);
  assert.equal(d.maxHumanity, 60);
  assert.equal(d.currentEmp, 4);
  assert.equal(d.cyberwareLoss, 7);
});

test('compétences : 67 compétences, 13 de base à 2, base = car + niveau', () => {
  const s = emptySheet();
  assert.equal(SKILLS.length, 67);
  assert.equal(SKILLS.filter(k => k[4]).length, 13);
  assert.equal(skillBase(s, SKILLS.find(k => k[0] === 'handgun')), 5);
  assert.equal(skillBase(s, SKILLS.find(k => k[0] === 'athletics')), 7);
});

test('normalisation : bornes et données invalides', () => {
  const s = normalizeSheet({ stats: { REF: 99 }, skills: { handgun: -3 }, role: 'Pirate', hp: 999, weapons: 'x' });
  assert.equal(s.stats.REF, 12);
  assert.equal(s.skills.handgun, 0);
  assert.equal(s.role, 'Solo');
  assert.equal(s.hp, derived(s).maxHp);
  assert.deepEqual(s.weapons, []);
});

test('état de blessure', () => {
  const s = emptySheet();
  assert.equal(woundState(s).level, 'ok');
  s.hp = 10; assert.equal(woundState(s).level, 'serious');
  s.hp = 0; assert.equal(woundState(s).level, 'mortal');
});

test('jets : 10 explose, 1 retranche', () => {
  const seq = vals => { let i = 0; return () => vals[i++]; };
  assert.deepEqual(rollCheck(12, seq([0.95, 0.35])), { first: 10, extra: 4, total: 26, critical: 'success' });
  assert.deepEqual(rollCheck(12, seq([0.0, 0.55])), { first: 1, extra: -6, total: 7, critical: 'failure' });
  assert.equal(rollCheck(12, seq([0.45])).total, 17);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySheet, normalizeSheet, PROGRESS_LIMIT } from '../red-rules.js';
import { award, buyRank, buySkill, canUndo, roleCost, skillCost, undoLast } from '../progression.js';

const sheetWith = patch => normalizeSheet({ ...emptySheet(), ...patch });

test('coûts du livre p. 411 : normal, difficile (×2), rôle', () => {
  for (let level = 1; level <= 10; level++) {
    const s = sheetWith({ skills: { handgun: level - 1, autofire: level - 1 } });
    assert.equal(skillCost(s, 'handgun'), 20 * level);
    assert.equal(skillCost(s, 'autofire'), 40 * level);
    if (level > 1) assert.equal(roleCost(sheetWith({ roleRank: level - 1 })), 60 * level);
  }
  const max = sheetWith({ ip: 9999, roleRank: 10, skills: { handgun: 10 } });
  assert.equal(skillCost(max, 'handgun'), null);
  assert.equal(roleCost(max), null);
  assert.equal(buySkill(max, 'handgun'), false);
  assert.equal(buyRank(max), false);
});

test('achat : un niveau à la fois, points débités, refus si insuffisant', () => {
  const s = sheetWith({ ip: 120, skills: { handgun: 5 } });
  assert.equal(buyRank(s), false);
  assert.equal(buySkill(s, 'handgun'), true);
  assert.equal(s.skills.handgun, 6);
  assert.equal(s.ip, 0);
  assert.equal(buySkill(s, 'handgun'), false);
  assert.equal(buySkill(s, 'inconnue'), false);
  assert.equal(s.progress.length, 1);
});

test('annulation : rend les points, dans l’ordre inverse', () => {
  const s = sheetWith({ ip: 400, roleRank: 4, skills: { handgun: 1 } });
  buyRank(s);
  buySkill(s, 'handgun');
  assert.equal(s.ip, 60);
  assert.ok(undoLast(s));
  assert.ok(undoLast(s));
  assert.deepEqual([s.ip, s.roleRank, s.skills.handgun, s.progress.length], [400, 4, 1, 0]);
  assert.equal(undoLast(s), false);
});

test('annulation refusée après une correction manuelle ; gain annulable par le MJ seulement', () => {
  const s = sheetWith({ skills: { handgun: 0 } });
  award(s, 40);
  assert.equal(canUndo(s), false);
  assert.equal(canUndo(s, { mj: true }), true);
  buySkill(s, 'handgun');
  s.skills.handgun = 3;
  assert.equal(canUndo(s, { mj: true }), false);
  assert.equal(award(s, -5), false);
});

test('historique conservé à la normalisation, nettoyé et borné', () => {
  const s = sheetWith({ ip: 0 });
  for (let i = 0; i < PROGRESS_LIMIT + 5; i++) award(s, 10);
  const again = normalizeSheet(JSON.parse(JSON.stringify(s)));
  assert.equal(again.progress.length, PROGRESS_LIMIT);
  assert.deepEqual(again.progress, s.progress);
  assert.deepEqual(normalizeSheet({ progress: [null, { kind: 'x' }, { kind: 'skill', id: '<b>' }] }).progress, []);
  assert.deepEqual(normalizeSheet({}).progress, []);
});

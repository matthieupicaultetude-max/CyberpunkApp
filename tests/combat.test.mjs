import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSheet } from '../red-rules.js';
import { NPC_PRESETS, attackPreview, attackSummary, bandFor, fromProfile, fromSheet, normalizeProfile, resolveAttack } from '../battle/combat.js';
import { normalizeMap } from '../battle/model.js';
import { WEAPON_KIND_IDS } from '../red-rules.js';

const seq = values => { let i = 0; return () => values[i++ % values.length]; };
const sheet = normalizeSheet({ handle: 'Kira', stats: { REF: 8, DEX: 7, BODY: 6, WILL: 6, MOVE: 5 }, skills: { handgun: 6, evasion: 4, melee: 4, autofire: 4, shoulderarms: 5 }, armor: { head: { sp: 11 }, body: { sp: 11 } }, weapons: [{ name: 'Pistolet très lourd', kind: 'handgun', damage: '4d6' }, { name: 'Katana', kind: 'melee', damage: '3d6' }, { name: 'FA', kind: 'assault', damage: '5d6' }] });
const ganger = { id: 'n1', label: 'Ganger', color: '#ff4d6d', profile: normalizeProfile({ preset: 'boosterganger' }) };

test('profils du livre valides', () => {
  for (const p of NPC_PRESETS) {
    assert.ok(p.hp > 0 && p.sp >= 0 && p.move > 0, p.id);
    for (const w of p.weapons) assert.ok(WEAPON_KIND_IDS.includes(w.kind), `${p.id} ${w.kind}`);
  }
  assert.equal(normalizeProfile({ preset: 'inconnu' }).preset, NPC_PRESETS[0].id);
  const map = normalizeMap({ tokens: [{ id: 'a', kind: 'npc', profile: { preset: 'outrider', hp: 12 } }, { id: 'b', kind: 'marker' }] });
  assert.equal(map.tokens[0].profile.hp, 12);
  assert.equal(map.tokens[1].profile, undefined);
});

test('fiche rapide joueur et PNJ', () => {
  const f = fromSheet('j1', sheet, '#c8ff3d');
  assert.equal(f.weapons[0].base, 14);
  assert.equal(f.weapons[1].base, 11);
  assert.equal(f.weapons.at(-1).kind, 'brawl');
  assert.ok(!f.weapons.some(w => w.thrown)); // pas de grenade sans grenade sur la fiche
  assert.equal(f.evasion, 11);
  assert.equal(f.spBody, 11);
  const g = fromProfile(ganger);
  assert.equal(g.hp, 20);
  assert.equal(g.weapons[0].base, 12);
  const hurt = fromProfile({ ...ganger, profile: { ...ganger.profile, hp: 8 } });
  assert.equal(hurt.wound.label, 'Gravement blessé');
  assert.equal(hurt.weapons[0].base, 10);
});

test('portées et DD', () => {
  assert.equal(bandFor(6), 0);
  assert.equal(bandFor(8), 1);
  assert.equal(bandFor(900), null);
  const f = fromSheet('j1', sheet, '#c8ff3d');
  const g = fromProfile(ganger);
  assert.equal(attackPreview(f, 0, g, 3).dv, 13);
  assert.equal(attackPreview(f, 0, g, 5).dv, 15);
  assert.equal(attackPreview(f, 0, g, 200).ok, false);
  assert.equal(attackPreview(f, 1, g, 2).ok, false);
  const melee = attackPreview(f, 1, g, 1);
  assert.ok(melee.opposed);
  assert.equal(melee.defense, 7);
  assert.equal(attackPreview(f, 2, g, 3, 'autofire').mode, 'autofire');
});

test('résolution : touche, armure, blessure critique, mêlée', () => {
  const f = fromSheet('j1', sheet, '#c8ff3d');
  const g = fromProfile(ganger);
  const p = attackPreview(f, 0, g, 3);
  // d10 = 6 (0.5) → 14 + 6 = 20 > 13 ; dégâts 6,6,1,1 → 14 − PA 4 = 10, critique +5
  const r = resolveAttack(p, g, seq([0.5, 0.99, 0.99, 0.01, 0.01]));
  assert.ok(r.hit);
  assert.equal(r.damage, 14);
  assert.equal(r.through, 10);
  assert.ok(r.critical);
  assert.equal(r.hpLoss, 15);
  assert.equal(r.ablate, 1);
  assert.match(attackSummary(p, r).text, /Touché/);
  const miss = resolveAttack(attackPreview(f, 0, g, 30), g, seq([0.05, 0.5]));
  assert.ok(!miss.hit);
  // Mêlée : armure divisée par deux (arrondi supérieur)
  const m = resolveAttack(attackPreview(f, 1, g, 1), g, seq([0.95, 0.5, 0.0, 0.0, 0.0, 0.0]));
  assert.equal(m.sp, 2);
});

import { BAND_CELLS, dvColor, movePace, nextTurn, normalizeInit, rangeRings, rollInitiative } from '../battle/combat.js';

test('anneaux de portée, couleurs, allures', () => {
  assert.deepEqual(BAND_CELLS.slice(0, 3), [3, 6, 12]);
  const rings = rangeRings({ kind: 'handgun' });
  assert.deepEqual(rings[0], { min: 1, max: 3, dv: 13 });
  assert.equal(rings[1].min, 4);
  assert.ok(rings.every(r => r.dv !== null));
  assert.ok(rangeRings({ kind: 'melee' })[0].melee);
  assert.equal(rangeRings({ kind: 'assault', autofire: 10 }, 'autofire')[0].dv, 22);
  assert.notEqual(dvColor(13), dvColor(30));
  assert.equal(movePace(4, 5), 'marche');
  assert.equal(movePace(9, 5), 'course');
  assert.equal(movePace(11, 5), 'trop loin');
});

test('initiative et tours', () => {
  const order = rollInitiative([{ id: 'a', ref: 8 }, { id: 'b', ref: 4 }], seq([0.0, 0.5, 0.95, 0.2]));
  // a : 8 + (1 − 3) = 6 ; b : 4 + (10 + 3) = 17
  assert.deepEqual(order.map(o => o.id), ['b', 'a']);
  let init = normalizeInit({ order, round: 1, current: 0 });
  init = nextTurn(init);
  assert.equal(init.current, 1);
  init = nextTurn(init);
  assert.deepEqual([init.current, init.round], [0, 2]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSheet } from '../red-rules.js';
import { attackPreview, blastPreview, fromProfile, fromSheet, normalizeProfile, resolveAttack } from '../battle/combat.js';
import { GRENADES, blastCells, cyberEffects, grenadeById, inBlast, resolveBlast, scatter } from '../battle/gear.js';

const seq = values => { let i = 0; return () => values[i++ % values.length]; };
const v = n => (n - 0.5) / 10; // valeur aléatoire qui donne n sur un d10
const s6 = n => (n - 0.5) / 6; // … sur un d6

test('cyberware reconnu sur la fiche', () => {
  const fx = cyberEffects([{ name: 'Lien neural' }, { name: 'Kerenzikov' }, { name: 'Armure sous-cutanée' }, { name: 'Wolvers' }, { name: 'Lunette de visée' }, { name: 'Poche sous-cutanée' }]);
  assert.equal(fx.initBonus, 2);
  assert.equal(fx.sp, 11);
  assert.equal(fx.scope, true);
  assert.deepEqual(fx.weapons.map(w => [w.name, w.damage]), [['Wolvers', '3d6']]);
  assert.equal(cyberEffects([{ name: 'Poche sous-cutanée' }]).sp, 0);
  assert.equal(cyberEffects([{ name: 'Skin Weave' }]).sp, 7);
});

test('fiche : armure implantée, armes de cyberbras, grenade, résistances', () => {
  const sheet = normalizeSheet({ handle: 'Kira', stats: { REF: 8, DEX: 7, BODY: 6, WILL: 6, TECH: 5, MOVE: 5 }, skills: { melee: 4, athletics: 3, resist: 2 }, armor: { head: { sp: 7 }, body: { sp: 7 } }, weapons: [{ name: 'Grenade incendiaire', kind: 'thrown', grenade: 'incendiary', damage: '6d6', qty: 2 }], cyberware: [{ name: 'Armure sous-cutanée' }, { name: 'Rippers' }, { name: 'Kerenzikov' }] });
  const f = fromSheet('j1', sheet, '#fff');
  assert.equal(f.spBody, 11);
  assert.equal(f.spHead, 11);
  assert.equal(f.initBonus, 2);
  const rip = f.weapons.find(w => w.name === 'Rippers');
  assert.equal(rip.base, 11); // DEX 7 + Mêlée 4
  const gren = f.weapons.find(w => w.thrown);
  assert.equal(gren.base, 10); // DEX 7 + Athlétisme 3
  assert.equal(gren.grenade, 'incendiary');
  assert.equal(gren.qty, 2);
  assert.equal(gren.slot, 0);
  assert.equal(gren.explosive, true);
  assert.equal(f.resist, 8);
  assert.equal(f.cybertech, 5);
});

test('PNJ du livre : athlétisme, résistance, Kerenzikov', () => {
  const off = fromProfile({ id: 'o', label: 'Off', profile: normalizeProfile({ preset: 'officer' }) });
  assert.equal(off.initBonus, 2);
  assert.equal(off.resist, 10);
  assert.equal(off.weapons.find(w => w.thrown).base, 10);
  assert.equal(fromProfile({ id: 'r', profile: normalizeProfile({ preset: 'outrider' }) }).scope, true);
});

test('tir visé : −8 (lunette +1), tête × 2', () => {
  const shooter = { weapons: [{ name: 'P', kind: 'handgun', damage: '2d6', base: 14 }], scope: true };
  const target = { evasion: 6, ref: 6, spHead: 4, spBody: 11 };
  const p = attackPreview(shooter, 0, target, 2, 'aim-head');
  assert.equal(p.base, 7);
  assert.equal(p.aim, 'head');
  const res = resolveAttack(p, target, seq([v(10), v(9), s6(6), s6(5)]));
  assert.equal(res.location, 'head');
  assert.equal(res.through, (11 - 4) * 2);
  assert.equal(attackPreview({ ...shooter, scope: false }, 0, target, 2, 'aim-leg').base, 6);
});

test('explosif : DD du lance-grenades, 25 m au lancer', () => {
  const a = { weapons: [{ name: 'G', kind: 'grenade', base: 10, thrown: true, explosive: true, damage: '6d6' }, { name: 'LG', kind: 'grenade', base: 12, explosive: true, damage: '6d6' }] };
  assert.equal(blastPreview(a, 0, 3).dv, 16);
  assert.equal(blastPreview(a, 0, 5).dv, 15);
  assert.equal(blastPreview(a, 0, 13).ok, false);
  assert.equal(blastPreview(a, 1, 13).ok, true);
});

test('zone 5 × 5 et dispersion', () => {
  assert.equal(blastCells({ col: 5, row: 5 }).length, 25);
  assert.ok(inBlast({ col: 5, row: 5 }, { col: 7, row: 3 }));
  assert.ok(!inBlast({ col: 5, row: 5 }, { col: 8, row: 5 }));
  const s = scatter({ col: 5, row: 5 }, seq([0.99, 0]));
  assert.deepEqual(s, { col: 7, row: 3 });
});

test('explosion : dégâts une fois, armure, esquive REF 8+, couverture', () => {
  const targets = [
    { id: 'a', col: 5, row: 5, fighter: { hp: 30, ref: 6, evasion: 6, spBody: 4 } },
    { id: 'b', col: 6, row: 5, fighter: { hp: 30, ref: 8, evasion: 12, spBody: 4 } },
    { id: 'c', col: 7, row: 7, fighter: { hp: 30, ref: 6, evasion: 6, spBody: 4 } },
    { id: 'd', col: 9, row: 5, fighter: { hp: 30, ref: 6, evasion: 6, spBody: 4 } },
  ];
  const cover = [{ id: 'w', type: 'steel-thick', col: 6, row: 6, hp: 50 }];
  // 6d6 = 3 × 6 = 18 ; esquive de b : 12 + 9 = 21 > 15
  const r = resolveBlast({ total: 15, center: { col: 5, row: 5 }, targets, cover, grenade: grenadeById('explosive'), random: seq([s6(3), s6(3), s6(3), s6(3), s6(3), s6(3), v(9)]) });
  assert.equal(r.damage, 18);
  const by = Object.fromEntries(r.results.map(x => [x.id, x]));
  assert.equal(by.a.hpLoss, 14);
  assert.equal(by.b.dodged, true);
  assert.equal(by.c.covered, 'w');
  assert.equal(by.d, undefined);
  assert.deepEqual(r.coverHits, [{ id: 'w', before: 50, after: 32 }]);
});

test('grenades spéciales : jet de résistance', () => {
  const targets = [{ id: 'a', col: 5, row: 5, fighter: { hp: 30, ref: 6, evasion: 6, spBody: 4, resist: 5 } }];
  const r = resolveBlast({ total: 15, center: { col: 5, row: 5 }, targets, grenade: grenadeById('poison'), random: seq([v(4), s6(2), s6(3)]) });
  assert.equal(r.damage, 0);
  assert.equal(r.results[0].failed, true);
  assert.equal(r.results[0].hpLoss, 5);
  const ok = resolveBlast({ total: 15, center: { col: 5, row: 5 }, targets, grenade: grenadeById('teargas'), random: seq([v(9)]) });
  assert.equal(ok.results[0].failed, false);
  assert.ok(GRENADES.find(g => g.id === 'smoke').smoke);
});

test('grenades sur la fiche : type et nombre gardés, valeurs invalides corrigées', () => {
  const s = normalizeSheet({ weapons: [{ name: 'G', kind: 'thrown', grenade: 'nope', qty: 99 }, { name: 'P', kind: 'handgun', grenade: 'smoke', qty: 3 }] });
  assert.equal(s.weapons[0].grenade, 'explosive');
  assert.equal(s.weapons[0].qty, 20);
  assert.equal(s.weapons[1].grenade, undefined);
  assert.equal(s.weapons[1].qty, undefined);
});

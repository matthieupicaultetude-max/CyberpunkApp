import test from 'node:test';
import assert from 'node:assert/strict';
import { BESTIARY, CATEGORIES, ENCOUNTERS, SOURCES, TIERS, countFor, encounterRoster } from '../bestiary/data.js';
import { addToMap } from '../bestiary/deploy.js';
import { NPC_PRESETS, fromProfile, normalizeProfile } from '../battle/combat.js';
import { normalizeMap } from '../battle/model.js';
import { WEAPON_KIND_IDS } from '../red-rules.js';

test('bestiaire : fiches complètes et cohérentes', () => {
  assert.ok(BESTIARY.length >= 60);
  assert.equal(NPC_PRESETS, BESTIARY);
  const ids = new Set();
  for (const p of BESTIARY) {
    assert.ok(!ids.has(p.id), `doublon ${p.id}`);
    ids.add(p.id);
    assert.ok(p.id.length <= 24, p.id);
    assert.ok(CATEGORIES.some(c => c.id === p.cat), `${p.id} catégorie`);
    assert.ok(TIERS.includes(p.tier), `${p.id} niveau`);
    assert.ok(SOURCES[p.source], `${p.id} source`);
    assert.ok(p.desc && p.gear && p.tactics, `${p.id} textes`);
    for (const k of ['hp', 'move', 'ref', 'dex', 'body', 'evasion', 'brawl', 'athletics', 'resist', 'cybertech']) assert.ok(Number.isInteger(p[k]) && p[k] > 0, `${p.id} ${k}`);
    assert.ok(Number.isInteger(p.sp) && p.sp >= 0, `${p.id} sp`);
    for (const w of p.weapons) {
      assert.ok(WEAPON_KIND_IDS.includes(w.kind), `${p.id} ${w.kind}`);
      assert.match(w.damage, /^\dd6$/, `${p.id} ${w.name}`);
      assert.ok(!/undefined|\(m[ée]diocre\)\s*\(/.test(w.name), `${p.id} ${w.name}`);
    }
    if (p.img) assert.match(p.image, /^https:\/\/static\.wikia\.nocookie\.net\//, `${p.id} image`);
  }
  // Les profils du livre gardent leurs identifiants (jetons déjà posés).
  for (const id of ['boosterganger', 'roadganger', 'operative', 'bodyguard', 'netrunner', 'reclaimer', 'officer', 'outrider']) assert.ok(ids.has(id), id);
});

test('bestiaire : fiche de combat d’un PNJ', () => {
  const psycho = fromProfile({ id: 'x', profile: normalizeProfile({ preset: 'cyberpsycho' }) });
  assert.equal(psycho.maxHp, 55);
  assert.ok(psycho.weapons.some(w => w.kind === 'grenade' && w.explosive));
  const assassin = fromProfile({ id: 'a', profile: normalizeProfile({ preset: 'h-assassin' }) });
  assert.equal(assassin.sandevistan, true);
  const clerk = fromProfile({ id: 'c', profile: normalizeProfile({ preset: 'ev-clerk' }) });
  assert.ok(!clerk.weapons.some(w => w.thrown), 'pas de grenade pour un civil');
  const worker = normalizeProfile({ preset: 'ev-construction' });
  assert.deepEqual([worker.spHead, worker.spBody], [7, 4]);
});

test('rencontres : membres connus et effectifs selon les joueurs', () => {
  for (const e of ENCOUNTERS) assert.ok(encounterRoster(e, 3).length >= 1, e.id);
  assert.equal(countFor('half', 3), 2);
  assert.equal(countFor('minus2', 2), 1);
  assert.equal(countFor('players', 4), 4);
  assert.equal(countFor(2, 4), 2);
  const trauma = encounterRoster(ENCOUNTERS.find(e => e.id === 'trauma'), 2);
  assert.equal(trauma.length, 5);
  assert.deepEqual(trauma.filter(r => r.id === 'tt-security').map(r => r.label), ['Trauma Team : sécurité 1', 'Trauma Team : sécurité 2']);
});

test('déploiement : cases libres, jetons valides, 60 au maximum', () => {
  const map = normalizeMap({ w: 1000, h: 1000, cols: 10 });
  const res = addToMap(map, { j1: { col: 5, row: 5 }, j2: null }, [{ id: 'maelstrom', label: 'Maelstrom 1' }, { id: 'ev-clerk', label: 'Vendeur' }], { hidden: true, idSeed: 1000 });
  assert.equal(res.added.length, 2);
  const cells = res.added.map(t => `${t.col},${t.row}`);
  assert.ok(!cells.includes('5,5') && new Set(cells).size === 2);
  assert.ok(res.added.every(t => t.hidden && t.kind === 'npc'));
  assert.equal(res.added[1].color, '#ffd23d'); // civil en jaune
  const again = normalizeMap(res.map);
  assert.equal(again.tokens.length, 2);
  assert.equal(again.tokens[0].profile.preset, 'maelstrom');
  const full = addToMap(normalizeMap({ w: 1000, h: 1000, cols: 10 }), {}, Array.from({ length: 70 }, () => ({ id: 'local' })), { idSeed: 5 });
  assert.equal(full.added.length, 60);
  assert.equal(full.skipped, 10);
});

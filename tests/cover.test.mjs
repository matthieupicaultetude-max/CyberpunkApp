import test from 'node:test';
import assert from 'node:assert/strict';
import { COVER_TYPES, blockingCover, coverType, damageCover, lineCells, normalizeCover } from '../battle/cover.js';

test('11 couvertures du livre avec leurs PV', () => {
  assert.equal(COVER_TYPES.length, 11);
  assert.equal(coverType('steel-thick').hp, 50);
  assert.equal(coverType('stone-thin').hp, 20);
  assert.equal(coverType('glass-thick').hp, 30);
  assert.equal(coverType('concrete-thin').hp, 10);
  assert.equal(coverType('wood-thin').hp, 5);
  assert.equal(coverType('plaster-thick').hp, 15);
  assert.equal(coverType('plaster-thin'), null);
});

test('normalisation : une case, PV bornés', () => {
  const g = { cols: 10, rows: 8 };
  const out = normalizeCover([
    { id: 'a', type: 'wood-thin', col: 2, row: 2, hp: 99 },
    { id: 'b', type: 'steel-thick', col: 2, row: 2 },
    { id: 'c', type: 'nope', col: 3, row: 3 },
    { id: 'd', type: 'stone-thick', col: 30, row: 1 },
  ], g);
  assert.deepEqual(out, [{ id: 'a', type: 'wood-thin', col: 2, row: 2, hp: 5 }]);
});

test('ligne de vue : cases entre tireur et cible', () => {
  assert.deepEqual(lineCells({ col: 0, row: 0 }, { col: 4, row: 0 }), [{ col: 1, row: 0 }, { col: 2, row: 0 }, { col: 3, row: 0 }]);
  assert.deepEqual(lineCells({ col: 0, row: 0 }, { col: 1, row: 0 }), []);
  assert.ok(lineCells({ col: 0, row: 0 }, { col: 3, row: 3 }).some(c => c.col === 1 && c.row === 1));
});

test('couverture qui bloque, détruite = plus de couverture', () => {
  const cover = [{ id: 'w', type: 'concrete-thick', col: 3, row: 0, hp: 25 }];
  assert.equal(blockingCover(cover, { col: 0, row: 0 }, { col: 4, row: 0 })?.id, 'w');
  assert.equal(blockingCover(cover, { col: 0, row: 2 }, { col: 4, row: 2 }), null);
  assert.equal(blockingCover([{ ...cover[0], hp: 0 }], { col: 0, row: 0 }, { col: 4, row: 0 }), null);
});

test('dégâts sur couverture : excédent perdu, acier insensible aux poings', () => {
  assert.deepEqual(damageCover({ type: 'concrete-thick', hp: 25 }, 17, 'sniper'), { immune: false, damage: 17, before: 25, after: 8, destroyed: false });
  assert.equal(damageCover({ type: 'concrete-thick', hp: 8 }, 17, 'sniper').after, 0);
  assert.equal(damageCover({ type: 'steel-thin', hp: 25 }, 12, 'brawl').immune, true);
  assert.equal(damageCover({ type: 'wood-thin', hp: 5 }, 3, 'brawl').after, 2);
});

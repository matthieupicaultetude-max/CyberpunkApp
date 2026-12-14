import test from 'node:test';
import assert from 'node:assert/strict';
import { cellAt, cellCenter, distance, distanceLabel, freeCellNear, grid, normalizeMap, normalizePos, occupied, visibleTokens } from '../battle/model.js';

test('quadrillage et cases', () => {
  const map = normalizeMap({ w: 2000, h: 1000, cols: 20 });
  assert.deepEqual([grid(map).cols, grid(map).rows, grid(map).cell], [20, 10, 100]);
  assert.deepEqual(cellAt(map, 250, 99), { col: 2, row: 0 });
  assert.deepEqual(cellAt(map, -50, 5000), { col: 0, row: 9 });
  assert.deepEqual(cellCenter(map, { col: 2, row: 0 }), { x: 250, y: 50 });
  const shifted = normalizeMap({ w: 2000, h: 1000, cols: 20, offX: 40, offY: 30 });
  assert.deepEqual([grid(shifted).cols, grid(shifted).rows], [19, 9]);
  assert.deepEqual(cellAt(shifted, 139, 129), { col: 0, row: 0 });
});

test('distance RED : diagonale = 1 case, 2 m par case', () => {
  assert.deepEqual(distance({ col: 0, row: 0 }, { col: 3, row: 5 }), { cells: 5, meters: 10 });
  assert.equal(distanceLabel({ col: 1, row: 1 }, { col: 2, row: 1 }), '1 case · 2 m');
});

test('jetons : normalisation, cases occupées, jetons cachés', () => {
  const map = normalizeMap({ w: 1000, h: 1000, cols: 10, tokens: [{ id: 'a', col: 99, row: 2, label: 'Garde', hidden: true }, { id: 'b', col: 1, row: 1, kind: 'marker' }] });
  assert.equal(map.tokens[0].col, 9);
  assert.equal(map.tokens[1].kind, 'marker');
  const positions = { j1: normalizePos({ col: 0, row: 0 }, map), j2: null };
  assert.ok(occupied(map, positions, { col: 0, row: 0 }));
  assert.ok(!occupied(map, positions, { col: 0, row: 0 }, 'j1'));
  const free = freeCellNear(map, positions, { col: 1, row: 1 });
  assert.ok(!occupied(map, positions, free));
  assert.equal(visibleTokens(map, 'j1').length, 1);
  assert.equal(visibleTokens(map, 'mj').length, 2);
  assert.equal(normalizePos(null, map), null);
  assert.equal(normalizeMap({ image: 'javascript:alert(1)' }).image, '');
});

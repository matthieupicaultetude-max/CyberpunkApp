import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PRESETS, makePreset, normalizePresetIndex, presetKey, presetToMap, removePreset } from '../battle/presets.js';

const map = { w: 1000, h: 1000, cols: 10, tokens: [{ id: 'a', col: 1, row: 1, label: 'Garde' }], cover: [{ id: 'c1', col: 3, row: 3, type: 'stone-thick' }] };

test('enregistrer une carte en preset', () => {
  const res = makePreset([], map, '  Entrepôt  ', 1000);
  assert.equal(res.index.length, 1);
  assert.deepEqual({ ...res.index[0] }, { id: res.id, name: 'Entrepôt', at: 1000, tokens: 1, cover: res.data.cover.length, image: false });
  assert.equal(res.data.tokens[0].label, 'Garde');
  assert.ok(presetKey(res.id).startsWith('fia-table-preset-'));
  assert.equal(res.replaced, false);
});

test('même nom : le preset est remplacé, pas dupliqué', () => {
  const a = makePreset([], map, 'Bar', 1000);
  const b = makePreset(a.index, { ...map, tokens: [] }, 'bar', 2000);
  assert.equal(b.id, a.id);
  assert.equal(b.replaced, true);
  assert.equal(b.index.length, 1);
  assert.equal(b.index[0].tokens, 0);
});

test('index : tri, nettoyage, suppression, limite', () => {
  const idx = normalizePresetIndex([{ id: 'x', name: 'Vieux', at: 1 }, { id: 'y', name: '', at: 5 }, { id: 'x', at: 9 }, { name: 'sans id' }, null]);
  assert.deepEqual(idx.map(p => p.id), ['y', 'x']);
  assert.equal(idx[0].name, 'Carte');
  assert.deepEqual(removePreset(idx, 'y').map(p => p.id), ['x']);
  const many = Array.from({ length: 40 }, (_, i) => ({ id: `p${i}`, at: i }));
  assert.equal(normalizePresetIndex(many).length, MAX_PRESETS);
  assert.deepEqual(normalizePresetIndex('nope'), []);
});

test('charger un preset redonne une carte valide', () => {
  const back = presetToMap(makePreset([], map, 'X').data);
  assert.equal(back.cols, 10);
  assert.equal(back.tokens.length, 1);
  assert.deepEqual(presetToMap(null).tokens, []);
});

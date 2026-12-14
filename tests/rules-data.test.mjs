import test from 'node:test';
import assert from 'node:assert/strict';
import { ruleSections, rangeTable, autofireTable, rangeBands } from '../rules-data.js';

test('sections et entrées non vides', () => {
  assert.ok(ruleSections.length >= 9);
  for (const s of ruleSections) {
    assert.ok(s.id && s.title && s.entries.length, s.id);
    for (const [title, body] of s.entries) assert.ok(title && body.length && body.every(l => l.length > 5), title);
  }
});

test('tableaux de portée complets', () => {
  for (const [name, dvs] of [...rangeTable, ...autofireTable]) assert.equal(dvs.length, rangeBands.length, name);
  assert.deepEqual(autofireTable[1][1].slice(0, 5), [22, 20, 17, 20, 25]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { isSyncedKey, normalizeCampaignCode, splitValue, joinValue, chunkId } from '../sync-model.js';

test('clés partagées et clés propres à l’appareil', () => {
  for (const key of ['fia-profile-j1', 'fia-npcs-v1', 'fia-plateau-v1', 'fia-glossary-editor-v1', 'fia-corporation-knowledge-v1'])
    assert.equal(isSyncedKey(key), true, key);
  for (const key of ['fia-session', 'fia-campaign', 'fia-client-id', 'fia-glossary-received-j1', 'autre', 'fia-a/b', null])
    assert.equal(isSyncedKey(key), false, String(key));
});

test('normalisation du code de campagne', () => {
  assert.equal(normalizeCampaignCode(' night city 45 '), 'NIGHT-CITY-45');
  assert.equal(normalizeCampaignCode('abc'), null);
  assert.equal(normalizeCampaignCode('x'.repeat(25)), null);
  assert.equal(normalizeCampaignCode('Été-2045!'), 'T-2045');
});

test('découpage et reconstitution', () => {
  const value = 'é'.repeat(10) + 'data:image/png;base64,' + 'A'.repeat(25);
  const parts = splitValue(value, 7);
  assert.ok(parts.every(p => p.length <= 7));
  assert.equal(joinValue(parts, parts.length), value);
  assert.equal(joinValue(parts.slice(1), parts.length), null);
  assert.deepEqual(splitValue(''), ['']);
  assert.equal(chunkId('fia-npcs-v1', 'r1', 2), 'fia-npcs-v1~r1~2');
});

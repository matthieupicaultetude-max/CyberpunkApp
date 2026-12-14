import test from 'node:test';
import assert from 'node:assert/strict';
import { placeLore, loreKeyFor, plateauMap } from '../place-lore.js';
import { places } from '../night-city-data.js';
import { corporationLayers } from '../corporation-map-data.js';
import { gangLayers } from '../gang-map-data.js';
import { mercLayers } from '../merc-map-data.js';

const ids = places.map(p => p.id);
for (const layer of [...corporationLayers, ...gangLayers, ...mercLayers]) {
  if (layer.hq?.id) ids.push(layer.hq.id);
  for (const site of layer.sites || []) ids.push(site.id);
}

test('chaque repère de la carte a une fiche de lore', () => {
  assert.deepEqual(ids.filter(id => !loreKeyFor(id)), []);
});

test('fiches complètes avec illustration du wiki', () => {
  for (const [key, lore] of Object.entries(placeLore)) {
    assert.match(lore.image, /^https:\/\/static\.wikia\.nocookie\.net\//, key);
    assert.ok(lore.history.length > 80 && lore.secrets.length > 40, key);
    assert.ok(lore.article && lore.imageFile, key);
  }
});

test('battle maps publiées avec le site', () => {
  assert.equal(plateauMap(placeLore.afterlife, '/CyberpunkApp/'), '/CyberpunkApp/cartes/afterlife.svg');
  assert.equal(plateauMap(placeLore.konpeki, '/CyberpunkApp/'), null);
  assert.equal(loreKeyFor('merc-afterlife-rogue'), 'afterlife');
  assert.equal(loreKeyFor('gang-animals-gim'), 'mall');
});

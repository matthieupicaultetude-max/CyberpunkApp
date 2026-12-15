import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_SCENES, addScene, allScenes, embedSrc, normalizeCustom, normalizeLive, youtubeId, youtubeStart } from '../ambiance/model.js';

test('youtubeId lit les formes de liens courantes', () => {
  for (const url of [
    'https://www.youtube.com/watch?v=pw3USRpEAqc',
    'youtube.com/watch?v=pw3USRpEAqc&t=30s',
    'https://youtu.be/pw3USRpEAqc?si=abc',
    'https://m.youtube.com/shorts/pw3USRpEAqc',
    'https://www.youtube.com/embed/pw3USRpEAqc',
    'pw3USRpEAqc',
  ])
    assert.equal(youtubeId(url), 'pw3USRpEAqc', url);
  assert.equal(youtubeId('https://vimeo.com/123'), '');
  assert.equal(youtubeId('https://evil.com/watch?v=pw3USRpEAqc'), '');
  assert.equal(youtubeId(''), '');
});

test('youtubeStart lit ?t=', () => {
  assert.equal(youtubeStart('https://youtu.be/pw3USRpEAqc?t=90'), 90);
  assert.equal(youtubeStart('https://youtu.be/pw3USRpEAqc?t=1m30s'), 90);
  assert.equal(youtubeStart('https://youtu.be/pw3USRpEAqc'), 0);
});

test("la scène de l'Afterlife est fournie avec vidéo et musique", () => {
  const a = BUILTIN_SCENES.find(s => s.id === 'afterlife');
  assert.ok(a.video && a.music);
  assert.equal(allScenes([])[0].id, 'afterlife');
});

test('ajout de scène : nom et lien requis, pas de doublon avec les scènes fournies', () => {
  assert.ok(addScene([], { name: '', video: 'pw3USRpEAqc' }).error);
  assert.ok(addScene([], { name: 'X', video: 'nope' }).error);
  const r = addScene([], { name: 'Kabuki', music: 'https://youtu.be/DkT0GPki6Fg?t=60' }, 1000);
  assert.equal(r.list.length, 1);
  assert.equal(r.scene.musicStart, 60);
  assert.equal(normalizeCustom([{ id: 'afterlife', name: 'Copie', video: 'pw3USRpEAqc' }]).length, 0);
});

test('embedSrc boucle, coupe le son sur demande et refuse un id invalide', () => {
  const src = embedSrc('pw3USRpEAqc', { mute: true, start: 12 });
  assert.match(src, /^https:\/\/www\.youtube\.com\/embed\/pw3USRpEAqc\?/);
  assert.match(src, /mute=1/);
  assert.match(src, /loop=1/);
  assert.match(src, /playlist=pw3USRpEAqc/);
  assert.match(src, /start=12/);
  assert.equal(embedSrc('"><script>'), '');
});

test('normalizeLive', () => {
  assert.equal(normalizeLive(null), null);
  assert.deepEqual(normalizeLive({ id: 'afterlife', at: 5 }), { id: 'afterlife', at: 5 });
});

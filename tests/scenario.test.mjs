import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyMap } from '../battle/model.js';
import {
  BLANK_MAP, MAX_QTY, addAct, addNpc, addScene, applyItem, buildTable, currentScenario, findScene, moveAct, moveNpc, moveScene, normalizeStore,
  npcCount, removeAct, removeOne, removeScene, sceneFromItem, setLiveScene, setMap, setQty,
} from '../scenario/model.js';

const boot = () => {
  const sc = currentScenario(normalizeStore(null));
  const [a] = sc.acts;
  const b = addAct(sc);
  const s1 = addScene(sc, a.id, { title: 'Un' });
  const s2 = addScene(sc, a.id, { title: 'Deux' });
  const s3 = addScene(sc, b.id, { title: 'Trois' });
  return { sc, a, b, s1, s2, s3 };
};
const titles = act => act.scenes.map(s => s.title);

test('sans sauvegarde : un scénario et un acte, avec des identifiants stables', () => {
  assert.deepEqual(normalizeStore(null), normalizeStore('abîmé'));
  assert.equal(normalizeStore(null).list[0].acts.length, 1);
});

test('la sauvegarde survit à un aller-retour, les PNJ inconnus sont écartés', () => {
  const store = normalizeStore(null);
  const s = addScene(currentScenario(store), 'a0', { title: 'Bar', npcs: [{ src: 'b', ref: 'local', qty: 2 }, { src: 'b', ref: 'inconnu' }] });
  assert.equal(s.npcs.length, 1);
  assert.deepEqual(normalizeStore(JSON.parse(JSON.stringify(store))), store);
});

test('déplacer des scènes dans un acte, entre actes, et déplacer un acte', () => {
  const { sc, a, b, s1, s3 } = boot();
  moveScene(sc, s1.id, a.id, 1);
  assert.deepEqual(titles(a), ['Deux', 'Un']);
  moveScene(sc, s3.id, a.id, 0);
  assert.deepEqual([titles(a), titles(b)], [['Trois', 'Deux', 'Un'], []]);
  moveAct(sc, b.id, 0);
  assert.deepEqual(sc.acts, [b, a]);
  assert.equal(moveScene(sc, 'absent', a.id), false);
});

test('supprimer : il reste toujours un acte, la scène en cours est oubliée', () => {
  const { sc, a, b, s1 } = boot();
  setLiveScene(sc, s1.id);
  removeScene(sc, s1.id);
  assert.equal(sc.live, '');
  removeAct(sc, a.id);
  removeAct(sc, b.id);
  assert.equal(sc.acts.length, 1);
});

test('PNJ : une seconde pose augmente le nombre, plafonné', () => {
  const { s1 } = boot();
  addNpc(s1, { src: 'b', ref: 'local' });
  addNpc(s1, { src: 'b', ref: 'local' }, 1, { col: 3, row: 4 });
  assert.equal(s1.npcs.length, 1);
  assert.deepEqual(s1.npcs[0].pos, [null, { col: 3, row: 4 }]);
  setQty(s1.npcs[0], 1); // l'exemplaire non placé part en premier
  assert.deepEqual(s1.npcs[0].pos, [{ col: 3, row: 4 }]);
  setQty(s1.npcs[0], 99);
  assert.equal(s1.npcs[0].pos.length, MAX_QTY);
  assert.equal(addNpc(s1, { src: 'b', ref: 'local' }), null);
});

test('PNJ : passer d’une scène à l’autre, retirer un exemplaire', () => {
  const { sc, s1, s2 } = boot();
  addNpc(s1, { src: 'b', ref: 'local' }, 2);
  addNpc(s2, { src: 'b', ref: 'local' });
  assert.equal(moveNpc(sc, s1.id, s1.npcs[0].id, s2.id), true);
  assert.deepEqual([npcCount(s1), npcCount(s2)], [0, 3]);
  for (let i = 0; i < 3; i++) removeOne(s2, s2.npcs[0].id, 0);
  assert.equal(s2.npcs.length, 0);
});

test('bibliothèque : rencontre, carte, ambiance et lieu', () => {
  const s = sceneFromItem({ type: 'enc', ref: 'locals', label: 'Racket de quartier' }, { players: 2 });
  assert.equal(s.title, 'Racket de quartier');
  assert.equal(s.type, 'fight');
  assert.equal(npcCount(s), 4);
  applyItem(s, { type: 'place', ref: 'afterlife' });
  applyItem(s, { type: 'amb', ref: 'afterlife' });
  applyItem(s, { type: 'map', ref: 'abc' });
  assert.deepEqual([s.place, s.ambiance, s.map], ['afterlife', 'afterlife', 'abc']);
  s.npcs[0].pos[0] = { col: 1, row: 1 };
  setMap(s, BLANK_MAP);
  assert.equal(s.npcs[0].pos[0], null);
});

test('lancer : la scène précédente devient jouée', () => {
  const { sc, s1, s2 } = boot();
  setLiveScene(sc, s1.id);
  setLiveScene(sc, s2.id);
  assert.equal(sc.live, s2.id);
  assert.equal(findScene(sc, s1.id).scene.played, true);
});

test('battlemap : places respectées, cases distinctes, PNJ cachés', () => {
  const s = sceneFromItem({ type: 'map', ref: BLANK_MAP });
  addNpc(s, { src: 'b', ref: 'local' }, 3);
  s.npcs[0].pos[2] = { col: 5, row: 6 };
  const { map, added } = buildTable(s, { table: { ...emptyMap(), tokens: [{ id: 'vieux', label: 'Ancien' }] }, positions: { j1: { col: 12, row: 7 } } });
  assert.equal(added, 3);
  assert.ok(map.tokens.every(t => t.hidden && t.label !== 'Ancien'));
  assert.deepEqual((({ col, row }) => ({ col, row }))(map.tokens.find(t => t.label.endsWith(' 3'))), { col: 5, row: 6 });
  assert.equal(new Set([...map.tokens, { col: 12, row: 7 }].map(t => `${t.col},${t.row}`)).size, 4);
  assert.equal(new Set(map.tokens.map(t => t.id)).size, 3);
});

test('battlemap : sans carte, les PNJ rejoignent la table ; 60 jetons maximum', () => {
  const s = sceneFromItem({ type: 'npc', src: 'b', ref: 'local', label: 'X' });
  setQty(s.npcs[0], 3);
  const tokens = Array.from({ length: 58 }, (_, i) => ({ id: `t${i}`, col: i % 24, row: Math.floor(i / 24) }));
  const res = buildTable(s, { table: { ...emptyMap(), tokens } });
  assert.equal(res.map.tokens.length, 60);
  assert.equal(res.skipped, 1);
});

test('battlemap : un contact garde son nom, son portrait et le profil choisi', () => {
  const s = sceneFromItem({ type: 'npc', src: 'c', ref: 'nix-1', label: 'Nix' });
  s.npcs[0].profile = 'corp-guard';
  const [t] = buildTable(s, { contacts: [{ id: 'nix-1', portrait: 'data:image/png;base64,AAAA' }] }).map.tokens;
  assert.deepEqual([t.label, t.profile.preset, t.portrait], ['Nix', 'corp-guard', 'data:image/png;base64,AAAA']);
});

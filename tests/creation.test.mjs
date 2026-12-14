import test from 'node:test';
import assert from 'node:assert/strict';
import { ROLES, SKILLS, derived } from '../red-rules.js';
import { SKILL_TEMPLATES, WEAPON_PACKAGES, OUTFIT_PACKAGES, CYBERWARE_PACKAGES, WEAPONS } from '../creation/packages.js';
import { STAT_TEMPLATES } from '../creation/stat-templates.js';
import { GENERAL_LIFEPATH, ROLE_LIFEPATH, CULTURES } from '../creation/lifepath.js';
import {
  newDraft, normalizeDraft, statsFromRow, statsFromColumns, statProblems, skillProblems, skillTotal, startSkills,
  startCompleteStats, rollAllLife, rollAllRoleLife, lifepathEntries, resolveGear, buildSheet, draftProblems, rollCount,
} from '../creation/model.js';

const seq = values => { let i = 0; return () => values[i++ % values.length]; };
const ids = new Set(SKILLS.map(s => s[0]));

test('chaque rôle a ses tableaux, paquets et parcours', () => {
  for (const [role] of ROLES) {
    assert.equal(STAT_TEMPLATES[role].length, 10, role);
    for (const row of STAT_TEMPLATES[role]) {
      assert.equal(row.length, 10, role);
      assert.ok(row.every(v => v >= 2 && v <= 8), `${role} ${row}`);
    }
    assert.ok(WEAPON_PACKAGES[role] && OUTFIT_PACKAGES[role] && CYBERWARE_PACKAGES[role], role);
    assert.ok(ROLE_LIFEPATH[role]?.length, role);
    for (const entry of WEAPON_PACKAGES[role]) for (const o of entry.split('|')) if (o.startsWith('w:')) assert.ok(WEAPONS[o.slice(2)], o);
  }
});

test('les modèles Streetrat valent 86 points sur 20 compétences connues', () => {
  for (const [role] of ROLES) {
    const skills = SKILL_TEMPLATES[role];
    assert.equal(Object.keys(skills).length, 20, role);
    for (const id of Object.keys(skills)) assert.ok(ids.has(id), `${role}: ${id}`);
    assert.equal(skillTotal(skills), 86, role);
  }
});

test('les tables du parcours ont autant d’options que de faces', () => {
  const check = t => {
    if (t.count) return t.each.forEach(check);
    if (!t.choice) assert.equal(t.options.length, t.die, t.id);
  };
  GENERAL_LIFEPATH.forEach(s => s.tables.forEach(check));
  Object.values(ROLE_LIFEPATH).forEach(list => list.forEach(check));
  assert.equal(CULTURES.length, 10);
});

test('caractéristiques Streetrat et Edgerunner', () => {
  assert.deepEqual(Object.values(statsFromRow('Rockerboy', 1)), STAT_TEMPLATES.Rockerboy[0]);
  const s = statsFromColumns('Solo', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(s.INT, STAT_TEMPLATES.Solo[0][0]);
  assert.equal(s.EMP, STAT_TEMPLATES.Solo[9][9]);
});

test('sur mesure : 62 points de caracs, 86 de compétences', () => {
  const draft = { ...newDraft(), method: 'complete', role: 'Solo', stats: startCompleteStats(), skills: startSkills('Solo') };
  assert.match(statProblems(draft)[0], /2 points/);
  draft.stats.INT = 8;
  assert.deepEqual(statProblems(draft), []);
  draft.stats.REF = 1; draft.stats.DEX = 7;
  assert.ok(statProblems(draft).some(p => /de 2 à 8/.test(p)));
  assert.deepEqual(skillProblems(draft), []);
  draft.skills.athletics = 0;
  assert.ok(skillProblems(draft).length);
});

test('edgerunner : compétences limitées à la liste du rôle', () => {
  const draft = { ...newDraft(), method: 'edgerunner', role: 'Netrunner', skills: startSkills('Netrunner') };
  assert.deepEqual(skillProblems(draft), []);
  draft.skills.handgun = 4; draft.skills.melee = 2;
  assert.ok(skillProblems(draft).some(p => /hors de la liste/.test(p)));
});

test('parcours de vie : tout lancer remplit chaque table', () => {
  const draft = { ...newDraft(), role: 'Rockerboy' };
  rollAllLife(draft, seq([0.95, 0.1, 0.5, 0.3]));
  rollAllRoleLife(draft, seq([0.2, 0.9, 0.4]));
  assert.ok(draft.culture && draft.language);
  for (const t of GENERAL_LIFEPATH.flatMap(s => s.tables)) assert.ok(draft.life[t.id] !== undefined, t.id);
  const entries = lifepathEntries(draft);
  assert.ok(entries.length > 15);
  assert.ok(entries.every(([l, v]) => l && v));
  assert.equal(rollCount(GENERAL_LIFEPATH[3].tables[0], seq([0.95, 0.1])).value.length, 3);
  assert.equal(rollCount(GENERAL_LIFEPATH[3].tables[0], seq([0.3])).value.length, 0);
});

test('fiche finale Streetrat', () => {
  const draft = normalizeDraft({ method: 'streetrat', role: 'Solo', handle: 'Vex', stats: statsFromRow('Solo', 3), skills: startSkills('Solo'), picks: { 'weapons.2': 1, 'cyber.2': 1 } });
  assert.deepEqual(draftProblems(draft), []);
  const sheet = buildSheet(draft);
  const dv = derived(sheet);
  assert.equal(sheet.handle, 'Vex');
  assert.equal(sheet.skills.language, 4);
  assert.equal(sheet.skills.autofire, 6);
  assert.equal(sheet.armor.body.sp, 11);
  assert.equal(sheet.eurodollars, 500);
  assert.equal(sheet.hp, dv.maxHp);
  assert.equal(sheet.humanity, sheet.stats.EMP * 10 - 14);
  assert.equal(dv.cyberwareLoss, 14);
  assert.equal(dv.currentEmp, sheet.stats.EMP - 2);
  assert.deepEqual(sheet.weapons.map(w => w.name), ['Fusil d’assaut', 'Pistolet très lourd']);
  assert.ok(sheet.gear.includes('Bouclier pare-balles'));
  assert.equal(sheet.cyberware[2].name, 'Wolvers');
});

test('fiche finale sur mesure : budget au lieu des paquets', () => {
  const stats = startCompleteStats(); stats.BODY = 8;
  const draft = normalizeDraft({ method: 'complete', role: 'Fixer', stats, skills: startSkills('Fixer') });
  const gear = resolveGear(draft);
  assert.equal(gear.cash, 3350);
  const sheet = buildSheet(draft);
  assert.equal(sheet.armor.body.sp, 0);
  assert.equal(sheet.humanity, 60);
});

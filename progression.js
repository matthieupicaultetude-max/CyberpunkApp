// Progression Cyberpunk RED (livre p. 409-411) : gain et dépense des points d'amélioration.
// Fonctions pures : elles modifient la fiche reçue et renvoient true si l'opération a eu lieu.
import { PROGRESS_LIMIT, SKILLS } from './red-rules.js';

export const MAX_LEVEL = 10;

/** Barème de fin de séance, colonne « Groupe » (p. 410-411). */
export const AWARDS = [
  [10, 'Mission ratée, mais le groupe s’est battu.'],
  [20, 'Objectifs atteints de justesse.'],
  [30, 'Bon travail d’équipe, la plupart des objectifs atteints.'],
  [40, 'La plupart des objectifs bien remplis, forte coopération.'],
  [50, 'Très bien rempli, avec quelques moments brillants.'],
  [60, 'Franc succès : tous les objectifs, plusieurs moments brillants.'],
  [70, 'Succès éclatant : tous les objectifs et plusieurs secondaires.'],
  [80, 'Légendaire : tous les objectifs, principaux et secondaires.'],
];

const skillById = id => SKILLS.find(([s]) => s === id);

/** Coût du niveau suivant d'une compétence : 20 × niveau (40 × si difficile), null au maximum. */
export function skillCost(sheet, id) {
  const next = (sheet.skills[id] || 0) + 1;
  return next > MAX_LEVEL ? null : next * (skillById(id)?.[3] ? 40 : 20);
}

/** Coût du rang suivant de la capacité de rôle : 60 × rang, null au maximum. */
export function roleCost(sheet) {
  const next = (sheet.roleRank || 0) + 1;
  return next > MAX_LEVEL ? null : next * 60;
}

function log(sheet, entry) {
  sheet.progress = [...(sheet.progress || []), { at: Date.now(), ...entry }].slice(-PROGRESS_LIMIT);
}

export function award(sheet, points) {
  const pts = Math.trunc(Number(points));
  if (!(pts > 0)) return false;
  sheet.ip += pts;
  log(sheet, { kind: 'award', id: '', to: 0, pts });
  return true;
}

export function buySkill(sheet, id) {
  if (!skillById(id)) return false;
  const pts = skillCost(sheet, id);
  if (pts === null || pts > sheet.ip) return false;
  sheet.ip -= pts;
  sheet.skills[id] = (sheet.skills[id] || 0) + 1;
  log(sheet, { kind: 'skill', id, to: sheet.skills[id], pts });
  return true;
}

export function buyRank(sheet) {
  const pts = roleCost(sheet);
  if (pts === null || pts > sheet.ip) return false;
  sheet.ip -= pts;
  sheet.roleRank += 1;
  log(sheet, { kind: 'role', id: sheet.role, to: sheet.roleRank, pts });
  return true;
}

/**
 * La dernière opération est-elle annulable ? Non si la fiche a été corrigée à la main depuis
 * (niveau, rôle ou points différents). Seul le MJ annule un gain.
 */
export function canUndo(sheet, { mj = false } = {}) {
  const last = sheet.progress?.at(-1);
  if (!last) return false;
  if (last.kind === 'award') return mj && sheet.ip >= last.pts;
  if (last.kind === 'role') return sheet.role === last.id && sheet.roleRank === last.to;
  return sheet.skills[last.id] === last.to;
}

export function undoLast(sheet, options) {
  if (!canUndo(sheet, options)) return false;
  const last = sheet.progress.at(-1);
  if (last.kind === 'award') sheet.ip -= last.pts;
  else {
    sheet.ip += last.pts;
    if (last.kind === 'role') sheet.roleRank -= 1;
    else sheet.skills[last.id] -= 1;
  }
  sheet.progress = sheet.progress.slice(0, -1);
  return true;
}

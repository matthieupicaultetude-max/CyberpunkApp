// Décors de la battlemap : blocs de couverture (livre de base p. 182-183).
// Règles d'or : on est à couvert si un objet capable d'arrêter une balle bloque la ligne de vue.
// Pas de couverture partielle. Une case (2 m × 2 m) de couverture a ses PV selon le matériau
// et l'épaisseur ; à 0 PV elle est détruite et l'excédent de dégâts est perdu.

const MATERIALS = [
  { id: 'steel', name: 'Acier', thick: 50, thin: 25, color: '#8fa3b8' },
  { id: 'stone', name: 'Pierre', thick: 40, thin: 20, color: '#b3a284' },
  { id: 'glass', name: 'Verre blindé', thick: 30, thin: 15, color: '#6fd3e8' },
  { id: 'concrete', name: 'Béton', thick: 25, thin: 10, color: '#a3a39b' },
  { id: 'wood', name: 'Bois', thick: 20, thin: 5, color: '#b47a43' },
  { id: 'plaster', name: 'Plâtre/plastique', thick: 15, thin: 0, color: '#e6dcc0' },
];

/** Exemples du livre (tableau « Cover Material and Thickness Examples »). */
const EXAMPLES = {
  'steel-thick': 'Porte de coffre, bloc moteur, borne incendie',
  'steel-thin': 'Portière, frigo, conteneur, porte métallique',
  'stone-thick': 'Rocher',
  'stone-thin': 'Statue',
  'glass-thick': 'Vitre de banque, pare-brise blindé',
  'glass-thin': 'Vitre de parloir, pare-brise blindé',
  'concrete-thick': 'Poteau, terminal, barricade',
  'concrete-thin': '',
  'wood-thick': 'Bar, arbre, mur en rondins',
  'wood-thin': 'Table renversée, armoire, porte en bois',
  'plaster-thick': 'Mur de bureau, canapé',
};

/** Les 11 couvertures possibles (le plâtre fin n'arrête pas une balle : pas de couverture). */
export const COVER_TYPES = MATERIALS.flatMap(m =>
  [true, false]
    .filter(thick => (thick ? m.thick : m.thin) > 0)
    .map(thick => {
      const id = `${m.id}-${thick ? 'thick' : 'thin'}`;
      return {
        id, material: m.id, thick, hp: thick ? m.thick : m.thin, color: m.color,
        name: `${m.name} ${thick ? 'épais' : 'fin'}`,
        examples: EXAMPLES[id] || '',
      };
    }),
);

export const coverType = id => COVER_TYPES.find(t => t.id === id) || null;

const int = (v, min, max, fallback) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Liste propre : une seule couverture par case, dans la grille. */
export function normalizeCover(input, g) {
  const seen = new Set();
  const out = [];
  for (const [i, c] of (Array.isArray(input) ? input : []).entries()) {
    const type = coverType(c?.type);
    if (!type) continue;
    const col = Math.round(Number(c.col));
    const row = Math.round(Number(c.row));
    if (!(col >= 0 && row >= 0 && col < g.cols && row < g.rows) || seen.has(`${col},${row}`)) continue;
    seen.add(`${col},${row}`);
    out.push({ id: String(c.id || `c${i}`).slice(0, 20), type: type.id, col, row, hp: int(c.hp, 0, type.hp, type.hp) });
    if (out.length >= 400) break;
  }
  return out;
}

export const coverAt = (cover, cell) => (cover || []).find(c => c.col === cell.col && c.row === cell.row) || null;
export const intact = c => !!c && c.hp > 0;

/** Cases traversées par la ligne de vue entre deux centres de cases (extrémités exclues). */
export function lineCells(a, b) {
  const dc = b.col - a.col;
  const dr = b.row - a.row;
  const steps = Math.max(Math.abs(dc), Math.abs(dr)) * 8;
  const cells = [];
  const seen = new Set([`${a.col},${a.row}`, `${b.col},${b.row}`]);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    // Petit décalage pour ne pas tomber pile sur un coin de case.
    const col = Math.floor(a.col + 0.5 + dc * t + 1e-6);
    const row = Math.floor(a.row + 0.5 + dr * t + 1e-6);
    const key = `${col},${row}`;
    if (seen.has(key)) continue;
    seen.add(key);
    cells.push({ col, row });
  }
  return cells;
}

/** Première couverture intacte que la balle rencontre entre le tireur et la cible, sinon null. */
export function blockingCover(cover, from, to) {
  if (!cover?.length) return null;
  for (const cell of lineCells(from, to)) {
    const c = coverAt(cover, cell);
    if (intact(c)) return c;
  }
  return null;
}

/**
 * Dégâts sur une couverture : pas d'armure, l'excédent est perdu.
 * L'acier ne craint ni la bagarre ni les arts martiaux (sauf cyberbras ou CORPS 10+, à l'appréciation du MJ).
 */
export function damageCover(block, damage, weaponKindId) {
  const type = coverType(block.type);
  if (type?.material === 'steel' && (weaponKindId === 'brawl' || weaponKindId === 'martial')) {
    return { immune: true, damage: 0, before: block.hp, after: block.hp, destroyed: false };
  }
  const after = Math.max(0, block.hp - Math.max(0, damage));
  return { immune: false, damage, before: block.hp, after, destroyed: after === 0 };
}

// Paquets de départ par rôle (livre de base Cyberpunk RED, p. 86-91, 98, 103, 117).
// Les entrées « a|b » proposent un choix ; « w:id » désigne une arme de WEAPONS.

// Les 13 compétences de base, dans l'ordre des colonnes des modèles Streetrat.
export const BASIC_SKILLS = [
  'athletics', 'brawling', 'concentration', 'conversation', 'education', 'evasion', 'firstaid',
  'humanperception', 'streetslang', 'localexpert', 'perception', 'persuasion', 'stealth',
];

const tpl = (basics, extras) => {
  const skills = Object.fromEntries(BASIC_SKILLS.map((id, i) => [id, basics[i]]));
  for (const part of extras.split(' ')) {
    const [, id, level] = part.match(/^([a-z]+)(\d+)$/);
    skills[id] = Number(level);
  }
  return skills;
};

// Modèle Streetrat : niveaux fixes des 20 compétences du rôle (86 points, langue native en plus).
export const SKILL_TEMPLATES = {
  Rockerboy: tpl([2, 6, 2, 2, 2, 6, 6, 6, 2, 4, 2, 6, 2], 'composition6 handgun6 melee6 grooming4 instrument6 streetwise6 wardrobe4'),
  Solo: tpl([2, 2, 2, 2, 2, 6, 6, 2, 2, 2, 6, 2, 2], 'autofire6 handgun6 interrogation6 melee6 resist6 shoulderarms6 tactics6'),
  Netrunner: tpl([2, 2, 2, 2, 6, 6, 2, 2, 2, 2, 2, 2, 6], 'basictech6 conceal6 cryptography6 cybertech6 electronics6 handgun6 library6'),
  Tech: tpl([2, 2, 2, 2, 6, 6, 6, 2, 2, 2, 2, 2, 2], 'basictech6 cybertech6 electronics6 landtech6 shoulderarms6 science6 weaponstech6'),
  Medtech: tpl([2, 2, 2, 6, 6, 6, 2, 6, 2, 2, 2, 2, 2], 'basictech6 cybertech4 deduction6 paramedic6 resist4 science6 shoulderarms6'),
  Media: tpl([2, 2, 2, 6, 2, 6, 2, 6, 2, 6, 6, 6, 2], 'bribery6 composition6 deduction6 handgun6 library4 lipreading4 photo4'),
  Exec: tpl([2, 2, 2, 6, 6, 6, 2, 6, 2, 2, 2, 6, 2], 'accounting6 bureaucracy6 business6 deduction6 handgun6 lipreading6 grooming4'),
  Lawman: tpl([2, 6, 2, 6, 2, 6, 2, 2, 2, 2, 2, 2, 2], 'autofire6 criminology6 deduction6 handgun6 interrogation6 shoulderarms6 tracking6'),
  Fixer: tpl([2, 2, 2, 6, 2, 6, 2, 6, 4, 6, 2, 4, 2], 'bribery6 business6 forgery6 handgun6 picklock4 streetwise6 trading6'),
  Nomad: tpl([2, 6, 2, 2, 2, 6, 6, 2, 2, 2, 4, 2, 6], 'animal6 drive6 handgun6 melee6 tracking6 trading6 wilderness6'),
};

export const SKILL_POINTS = 86;
export const STAT_POINTS = 62;
export const NATIVE_LANGUAGE_LEVEL = 4;

export const WEAPONS = {
  hpistol: { name: 'Pistolet lourd', kind: 'handgun', damage: '3d6', rof: '2' },
  vhpistol: { name: 'Pistolet très lourd', kind: 'handgun', damage: '4d6', rof: '1' },
  assault: { name: 'Fusil d’assaut', kind: 'assault', damage: '5d6', rof: '1' },
  shotgun: { name: 'Fusil à pompe', kind: 'shotgun', damage: '5d6', rof: '1' },
  lmelee: { name: 'Arme de mêlée légère', kind: 'melee', damage: '1d6', rof: '2' },
  hmelee: { name: 'Arme de mêlée lourde', kind: 'melee', damage: '3d6', rof: '2' },
  flashbang: { name: 'Grenade flashbang', kind: 'thrown', grenade: 'flashbang', damage: '', rof: '1', qty: 1 },
  teargas2: { name: 'Grenade lacrymogène', kind: 'thrown', grenade: 'teargas', damage: '', rof: '1', qty: 2 },
  smoke2: { name: 'Grenade fumigène', kind: 'thrown', grenade: 'smoke', damage: '', rof: '1', qty: 2 },
};

// Toutes les armures de départ : Armorjack léger, tête et corps, PA 11.
export const START_ARMOR = { name: 'Armorjack léger', sp: 11 };
export const START_CASH = 500;
export const COMPLETE_CASH = 2550;
export const COMPLETE_FASHION = 800;

export const WEAPON_PACKAGES = {
  Rockerboy: ['w:vhpistol', 'Munitions pistolet très lourd ×50', 'w:hmelee|w:flashbang', 'w:teargas2'],
  Solo: ['w:assault', 'w:vhpistol', 'w:hmelee|Bouclier pare-balles', 'Munitions pistolet très lourd ×30', 'Munitions fusil ×70'],
  Netrunner: ['w:vhpistol', 'Munitions pistolet très lourd ×30'],
  Tech: ['w:shotgun|w:assault', 'Cartouches ×100|Munitions fusil ×100', 'w:flashbang'],
  Medtech: ['w:shotgun|w:assault', 'Munitions ×100', 'Munitions incendiaires ×10', 'w:smoke2', 'Bouclier pare-balles'],
  Media: ['w:hpistol|w:vhpistol', 'Munitions de pistolet ×50'],
  Exec: ['w:vhpistol', 'Munitions pistolet très lourd ×50'],
  Lawman: ['w:assault|w:shotgun', 'w:hpistol', 'Munitions ×100', 'Munitions pistolet lourd ×30', 'Bouclier pare-balles|w:smoke2'],
  Fixer: ['w:hpistol|w:vhpistol', 'w:hpistol|w:vhpistol', 'w:lmelee', 'Munitions de pistolet ×100'],
  Nomad: ['w:hpistol|w:vhpistol', 'Munitions de pistolet ×100', 'w:hmelee|w:hpistol'],
};

export const OUTFIT_PACKAGES = {
  Rockerboy: ['Agent', 'Ordinateur', 'Guitare électrique|Détecteur de micros', 'Peinture fluo ×5', 'Ampli de poche', 'Scanner radio / lecteur de musique', 'Caméra vidéo', 'Vêtements : Generic Chic, Leisurewear, Urban Flash'],
  Solo: ['Agent', 'Vêtements : Leisurewear (chaussures ×2, veste ×3, lunettes miroir, bas ×2, hauts ×2)'],
  Netrunner: ['Agent', 'Cyberdeck (7 emplacements)', 'Lunettes de Virtualité', 'Programme : Armor', 'Programme : Sword', 'Programme : See Ya|Programme : Eraser', 'Programme : Sword|Programme : Vrizzbolt', 'Programme : Worm|Programme : Sword', 'Vêtements : Generic Chic, Leisurewear, Urban Flash'],
  Tech: ['Agent', 'Masque anti-smog', 'Téléphone jetable', 'Ruban adhésif ×5', 'Lampe torche', 'Fusées de détresse ×6', 'Sac de technicien', 'Vêtements : Generic Chic, Leisurewear'],
  Medtech: ['Agent', 'Airhypo', 'Menottes', 'Lampe torche', 'Peinture fluo', 'Sac de Medtech', 'Vêtements : Generic Chic, Leisurewear'],
  Media: ['Agent', 'Enregistreur audio', 'Jumelles', 'Téléphones jetables ×2|Grappin', 'Lampe torche', 'Ordinateur', 'Scanner radio / lecteur de musique', 'Brouilleur / débrouilleur', 'Caméra vidéo', 'Vêtements : Generic Chic, Leisurewear, Urban Flash'],
  Exec: ['Radios ×4', 'Brouilleur / débrouilleur', 'Vêtements : Businesswear complet, bijoux ×2'],
  Lawman: ['Agent', 'Lampe torche', 'Menottes ×2', 'Radio', 'Fusées de détresse ×10', 'Vêtements : Generic Chic, Leisurewear'],
  Fixer: ['Agent', 'Détecteur de micros', 'Ordinateur', 'Téléphones jetables ×2', 'Vêtements : Generic Chic, Leisurewear, Urban Flash'],
  Nomad: ['Agent', 'Masque anti-smog', 'Ruban adhésif', 'Lampe torche', 'Grappin', 'Lit gonflable et sac de couchage', 'Sac de Medtech', 'Radios ×2', 'Corde', 'Techtool', 'Tente et matériel de camping', 'Vêtements : Bohème, cuirs nomades'],
};

// Implants de départ et perte d'Humanité totale du paquet (et baisse d'EMP correspondante).
export const CYBERWARE_PACKAGES = {
  Rockerboy: { items: ['Enregistreur audio', 'Chemskin', 'Suite cyberaudio', 'Tech Hair'], loss: 9 },
  Solo: { items: ['Biomoniteur', 'Lien neural', 'Sandevistan|Wolvers'], loss: 14 },
  Netrunner: { items: ['Prises d’interface', 'Lien neural', 'Shift Tacts'], loss: 14 },
  Tech: { items: ['Cyberœil', 'MicroOptics', 'Skinwatch', 'Main-outil'], loss: 12 },
  Medtech: { items: ['Biomoniteur', 'Cyberœil', 'Filtres nasaux|Liants toxiques', 'TeleOptics'], loss: 12 },
  Media: { items: ['Ouïe amplifiée|Analyseur de stress vocal', 'Suite cyberaudio', 'Tatouage lumineux'], loss: 10 },
  Exec: { items: ['Biomoniteur|Tech Hair', 'Suite cyberaudio', 'Agent interne', 'Liants toxiques|Filtres nasaux'], loss: 12 },
  Lawman: { items: ['Holster caché', 'Poche sous-cutanée'], loss: 10 },
  Fixer: { items: ['Suite cyberaudio', 'Agent interne', 'Poche sous-cutanée', 'Analyseur de stress vocal|Ouïe amplifiée'], loss: 16 },
  Nomad: { items: ['Prises d’interface|Wolvers', 'Lien neural'], loss: 14 },
};

// Bestiaire du MJ : profils de combat prêts à poser sur la battlemap.
// Sources : livre de base Cyberpunk RED (p. 224, 412-420), DLC gratuits de R. Talsorian
// (Hardened Mooks, Hardened Lieutenants, Hardened Mini-Bosses, Everyday People) et adaptations
// des gangs de Cyberpunk 2077 bâties sur ces profils officiels.
// Les bases d'attaque incluent déjà caractéristique + compétence (comme sur les blocs du livre).
import { WIKI_IMAGES } from './images.js';

export const CATEGORIES = [
  { id: 'street', label: 'Rue & gangs', icon: '☠' },
  { id: 'corp', label: 'Corpos & sécurité', icon: '◆' },
  { id: 'law', label: 'Police & secours', icon: '✚' },
  { id: 'nomad', label: 'Nomades', icon: '⛟' },
  { id: 'net', label: 'Netrunners', icon: '⌬' },
  { id: 'civil', label: 'Civils', icon: '☺' },
];

export const TIERS = ['Civil', 'Mook', 'Lieutenant', 'Mini-boss', 'Boss'];

export const SOURCES = {
  core: 'Livre de base, p. 412-416',
  table: 'Livre de base, tables de rencontres p. 417-420',
  trauma: 'Livre de base, Trauma Team p. 224',
  hmooks: 'DLC gratuit « Hardened Mooks » (R. Talsorian, 2021)',
  hlts: 'DLC gratuit « Hardened Lieutenants » (R. Talsorian, 2021)',
  hmb: 'DLC gratuit « Hardened Mini-Bosses » (R. Talsorian, 2022)',
  everyday: 'DLC gratuit « Everyday People » (R. Talsorian, 2026)',
  cp2077: 'Adaptation Cyberpunk 2077 sur un profil officiel',
};

const w = (name, kind, damage, base, autofire) => ({ name, kind, damage, base, ...(autofire ? { autofire } : {}) });

// Raccourcis d'armes courantes (dégâts du livre).
const VHP = (b, pq) => w(`Pistolet très lourd${pq ? ' (médiocre)' : ''}`, 'handgun', '4d6', b);
const HP = (b, pq) => w(`Pistolet lourd${pq ? ' (médiocre)' : ''}`, 'handgun', '3d6', b);
const MP = (b, pq) => w(`Pistolet moyen${pq ? ' (médiocre)' : ''}`, 'handgun', '2d6', b);
const AR = (b, a, pq) => w(`Fusil d’assaut${pq ? ' (médiocre)' : ''}`, 'assault', '5d6', b, a);
const SG = (b, pq) => w(`Fusil à pompe${pq ? ' (médiocre)' : ''}`, 'shotgun', '5d6', b);
const SMG = (b, a, pq) => w(`Pistolet-mitrailleur${pq ? ' (médiocre)' : ''}`, 'smg', '2d6', b, a);
const HSMG = (b, a, pq) => w(`PM lourd${pq ? ' (médiocre)' : ''}`, 'smg', '3d6', b, a);
const LM = (b, n = 'Arme de mêlée légère') => w(n, 'melee', '1d6', b);
const MM = (b, n = 'Arme de mêlée moyenne') => w(n, 'melee', '2d6', b);
const HM = (b, n = 'Arme de mêlée lourde') => w(n, 'melee', '3d6', b);
const VHM = (b, n = 'Arme de mêlée très lourde') => w(n, 'melee', '4d6', b);

/**
 * Chaque entrée : profil de combat (hp, sp, move, ref, dex, body, evasion, brawl, athletics, resist, cybertech, weapons)
 * + fiche du bestiaire (cat, desc, tactics, gear, source, img, estimated si des bases ont été estimées).
 */
export const BESTIARY = [
  /* ---------- Livre de base : les dix profils (p. 412-416) ---------- */
  { id: 'boosterganger', name: 'Boosterganger', tier: 'Mook', cat: 'street', source: 'core', img: 'Maelstrom Member 2020NC.png',
    hp: 20, sp: 4, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2,
    weapons: [VHP(12, true), w('Rippers', 'melee', '2d6', 11)],
    desc: 'Punk chromé d’un boostergang, plus de bravade que de discipline.', tactics: 'Attaque en meute, fuit dès que le chef tombe.', gear: 'Blouson cuir, Rippers, Techhair, téléphone jetable.' },
  { id: 'roadganger', name: 'Road Ganger', tier: 'Mook', cat: 'nomad', source: 'core', img: 'Nomad Role Infobox CPRED.png',
    hp: 25, sp: 4, move: 3, ref: 6, dex: 4, body: 3, evasion: 6, brawl: 6, athletics: 10, resist: 3, cybertech: 4,
    weapons: [VHP(10), w('Arbalète', 'bow', '4d6', 10), LM(8)],
    desc: 'Pillard des Badlands, toujours sur une moto ou un pick-up.', tactics: 'Harcèle depuis les véhicules, tire puis se replie.', gear: 'Cuir, carreaux d’arbalète, corde, lampe.' },
  { id: 'operative', name: 'Agent de sécurité', tier: 'Mook', cat: 'corp', source: 'core', img: 'Arasaka M&F Troops.png',
    hp: 30, sp: 7, move: 3, ref: 7, dex: 4, body: 5, evasion: 6, brawl: 6, athletics: 8, resist: 5, cybertech: 2,
    weapons: [AR(10, 10, true), VHP(10), MM(6)],
    desc: 'Vigile corpo standard : Kevlar, fusil d’assaut bas de gamme, radio.', tactics: 'Tient sa position et appelle des renforts.', gear: 'Kevlar, radio, menottes, lampe.' },
  { id: 'bodyguard', name: 'Garde du corps', tier: 'Mook', cat: 'corp', source: 'core', img: 'Stefan-kopinski-cp25-animals-solo.jpg',
    hp: 35, sp: 7, move: 4, ref: 6, dex: 5, body: 6, evasion: 7, brawl: 11, athletics: 9, resist: 8, cybertech: 2,
    weapons: [SG(10, true), VHP(10)],
    desc: 'Montagne de muscles payée pour s’interposer.', tactics: 'Reste au contact de son client, tire au fusil à pompe à bout portant.', gear: 'Kevlar, radio, lunettes noires.' },
  { id: 'netrunner', name: 'Netrunner', tier: 'Lieutenant', cat: 'net', source: 'core', img: 'Netrunner Role Infobox CPRED.png',
    hp: 30, sp: 11, move: 5, ref: 5, dex: 4, body: 3, evasion: 6, brawl: 6, athletics: 9, resist: 7, cybertech: 7,
    weapons: [VHP(10)],
    desc: 'Pirate du NET qui ouvre les portes, coupe les caméras ou grille les cyberyeux.', tactics: 'Reste à couvert derrière les mooks, à 6 m d’un point d’accès.', gear: 'Armure légère, cyberdeck (Sword, Armor, Hellbolt), lunettes de virtualité.' },
  { id: 'reclaimer', name: 'Chef reclaimer', tier: 'Lieutenant', cat: 'nomad', source: 'core', img: 'Tech Role Infobox CPRED.png',
    hp: 40, sp: 11, move: 4, ref: 6, dex: 6, body: 6, evasion: 8, brawl: 8, athletics: 12, resist: 10, cybertech: 5,
    weapons: [SG(10), HP(10), HM(10)],
    desc: 'Chef d’équipe de récupérateurs qui remettent en état la ville en ruine.', tactics: 'Mène l’assaut au fusil à pompe, protège son matériel.', gear: 'Armure légère, tente et matériel de camp, outils.' },
  { id: 'officer', name: 'Officier de sécurité', tier: 'Lieutenant', cat: 'corp', source: 'core', img: 'Lawman Role Infobox CPRED.png',
    hp: 40, sp: 13, move: 4, ref: 6, dex: 4, body: 7, evasion: 8, brawl: 8, athletics: 10, resist: 10, cybertech: 4, initBonus: 2, cyber: ['Kerenzikov +2 initiative'],
    weapons: [AR(8, 10), VHP(8), MM(8)],
    desc: 'Chef de patrouille corpo ou flic expérimenté, ralenti par son bouclier.', tactics: 'Avance derrière son bouclier pare-balles (10 PV), coordonne les agents.', gear: 'Armorjack moyenne, bouclier pare-balles, jumelles, menottes, Kerenzikov.' },
  { id: 'outrider', name: 'Outrider', tier: 'Mini-boss', cat: 'nomad', source: 'core', img: 'Stefan-kopinski-cp16-aldecaldos-solo.jpg',
    hp: 40, sp: 11, move: 6, ref: 8, dex: 8, body: 6, evasion: 14, brawl: 14, athletics: 14, resist: 12, cybertech: 3, scope: true, cyber: ['Lunette +1 tir visé'],
    weapons: [AR(14, 12), VHP(14), LM(12)],
    desc: 'Éclaireur nomade aguerri, yeux augmentés et traceurs à tête chercheuse.', tactics: 'Tire de loin avec sa lunette, change de position à chaque round.', gear: 'Armorjack légère, cyberaudio, cybereye (lunette, téléoptique), traceurs.' },
  { id: 'pyro', name: 'Pyro', tier: 'Mini-boss', cat: 'street', source: 'core', img: 'Stefan-kopinski-cp02-maelstrom-techie.jpg',
    hp: 35, sp: 11, move: 6, ref: 8, dex: 6, body: 5, evasion: 13, brawl: 10, athletics: 11, resist: 14, cybertech: 12,
    weapons: [w('Lance-flammes', 'shotgun', '3d6', 14), HP(14), HM(13)],
    desc: 'Démolisseur qui aime voir brûler les choses (Conscience du combat 4).', tactics: 'Arrose les couverts au lance-flammes, finit à la grenade incendiaire.', gear: 'Armorjack légère, grenade incendiaire, grenade aveuglante, anti-éblouissement, filtres nasaux.' },
  { id: 'cyberpsycho', name: 'Cyberpsycho', tier: 'Boss', cat: 'street', source: 'core', img: 'Maine by Yoshiyuki Kaneko CPEDGE.png',
    hp: 55, sp: 11, move: 8, ref: 8, dex: 8, body: 10, evasion: 13, brawl: 15, athletics: 16, resist: 15, cybertech: 11, cyber: ['Éditeur de douleur', 'Muscles greffés'],
    weapons: [w('Lance-grenades escamotable', 'grenade', '6d6', 14), HSMG(12, 14), w('Cyberserpent', 'melee', '4d6', 17), w('Wolvers', 'melee', '3d6', 17)],
    desc: 'Un humain perdu dans le chrome. Combat de boss : à réserver à une équipe prête.', tactics: 'Charge, saute (propulseurs de jambes), ne recule jamais. Appeler MaxTac.', gear: 'Armure sous-cutanée, 2 cyberbras, 2 cyberjambes, grenades perforantes ×2.' },

  /* ---------- Variantes des tables de rencontres (p. 417-420) ---------- */
  { id: 'ncpd-patrol', name: 'Patrouilleur NCPD', tier: 'Mook', cat: 'law', source: 'table', img: 'NCPD Officers 01 2020PS.png',
    hp: 30, sp: 7, move: 3, ref: 7, dex: 4, body: 5, evasion: 6, brawl: 6, athletics: 8, resist: 5, cybertech: 2,
    weapons: [AR(10, 10), VHP(10), HM(6, 'Matraque lourde')],
    desc: 'Flic de patrouille : contrôle d’identité, puis renforts (3 agents) si on discute.', tactics: 'Tire d’abord, remplit les papiers ensuite.', gear: 'Kevlar, radio, menottes.' },
  { id: 'corp-guard', name: 'Garde corpo (jour)', tier: 'Mook', cat: 'corp', source: 'table', img: 'Arasaka Soldier.png',
    hp: 30, sp: 11, move: 3, ref: 7, dex: 4, body: 5, evasion: 6, brawl: 6, athletics: 8, resist: 5, cybertech: 2,
    weapons: [SMG(10, 10, true), VHP(10), MM(6)],
    desc: 'Garde de bas niveau qui patrouille autour d’un site corpo.', tactics: '« Circulez. » Appelle la sécurité au moindre doute.', gear: 'Armorjack légère, radio.' },
  { id: 'corp-guard-night', name: 'Garde corpo (nuit)', tier: 'Mook', cat: 'corp', source: 'table', img: 'Militech Soldier p1.png',
    hp: 30, sp: 13, move: 3, ref: 7, dex: 4, body: 5, evasion: 6, brawl: 6, athletics: 8, resist: 5, cybertech: 2,
    weapons: [HSMG(10, 10, true), VHP(10), MM(6)],
    desc: 'Patrouille de nuit, mieux armée et mieux protégée.', tactics: 'Feu automatique sur tout ce qui n’a pas de badge.', gear: 'Armorjack lourde, PM lourd, radio.' },
  { id: 'field-tech', name: 'Tech de terrain', tier: 'Mook', cat: 'corp', source: 'table', img: 'Militech Field Engineer Infobox CP2077.png',
    hp: 35, sp: 7, move: 4, ref: 6, dex: 5, body: 6, evasion: 7, brawl: 11, athletics: 9, resist: 8, cybertech: 6,
    weapons: [SG(10)], cyber: ['Main-outil', 'Cybereye MicroOptique'],
    desc: 'Technicien de la ville ou d’une corpo, en intervention sur un réseau.', tactics: 'Se défend au fusil à pompe, protège sa caisse à outils.', gear: 'Gilet Kevlar, caisse d’outils, AV-4 à proximité.' },
  { id: 'private-eye', name: 'Détective privé', tier: 'Lieutenant', cat: 'law', source: 'table', img: 'NCPD Detective CP2020.png',
    hp: 40, sp: 13, move: 6, ref: 8, dex: 6, body: 7, evasion: 10, brawl: 10, athletics: 10, resist: 10, cybertech: 4, initBonus: 2, cyber: ['Kerenzikov +2 initiative'],
    weapons: [VHP(10), HM(10, 'Matraque lourde')],
    desc: 'Privé qui file quelqu’un ou cuisine un indic au coin de la rue.', tactics: 'Préfère les questions aux balles, sauf si on le menace.', gear: 'Armorjack moyenne, jumelles, menottes.' },
  { id: 'corporate', name: 'Corporatiste', tier: 'Mook', cat: 'corp', source: 'table', img: 'Corpo Set M CP2077.png',
    hp: 20, sp: 7, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2,
    weapons: [MP(12)], cyber: ['Cyberaudio'],
    desc: 'Cadre d’une firme locale qui cherche un taxi. Costume tissé de Kevlar.', tactics: 'Appelle des renforts corpo (gardes) dès qu’il se sent menacé.', gear: 'Costume Kevlar, scanner radio, agent.' },
  { id: 'local', name: 'Habitant du quartier', tier: 'Civil', cat: 'civil', source: 'table', img: 'Street Kid Set M.png',
    hp: 20, sp: 4, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2,
    weapons: [],
    desc: 'Jeune du coin, souvent la victime d’un racket ou d’un passage à tabac.', tactics: 'Fuit ou se cache. Peut devenir un contact s’il est sauvé.', gear: 'Blouson cuir.' },
  { id: 'red-chrome', name: 'Red Chrome Legion', tier: 'Mook', cat: 'street', source: 'table', img: 'Stefan-kopinski-cp22-the-mox-solo.jpg',
    hp: 20, sp: 13, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2,
    weapons: [VHP(12, true), w('Rippers', 'melee', '2d6', 11)],
    desc: 'Gang de rackets du quartier, sous armure lourde.', tactics: 'Encercle et rackette, nombre égal aux joueurs.', gear: 'Armorjack lourde, Rippers.' },
  { id: 'inquisitor', name: 'Inquisiteur', tier: 'Mook', cat: 'street', source: 'table', img: 'Stefan-kopinski-cp87-scavengers-netrunner.jpg',
    hp: 20, sp: 4, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2,
    weapons: [VHP(12, true), MM(11)],
    desc: 'Fanatique anti-chrome qui frappe ceux qui portent des yeux de designer.', tactics: 'Vise en priorité les personnages les plus cybernétisés.', gear: 'Cuir, armes de mêlée, aucune cybernétique.' },
  { id: 'media-crew', name: 'Équipe média', tier: 'Civil', cat: 'civil', source: 'table', img: 'Media Role Infobox CPRED.png',
    hp: 20, sp: 7, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2,
    weapons: [HP(12)], cyber: ['Cybereye MicroVidéo', 'Ouïe amplifiée'],
    desc: 'Caméraman et journaliste en planque sur un sujet chaud.', tactics: 'Filme tout. Fuit au premier coup de feu, avec les images.', gear: 'Kevlar, caméra, cyberaudio.' },
  { id: 'scavver', name: 'Scavver', tier: 'Mook', cat: 'street', source: 'table', img: 'Stefan-kopinski-cp85-scavengers-solo.jpg',
    hp: 20, sp: 4, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2,
    weapons: [VHP(12, true), LM(11, 'Couteau de fortune')],
    desc: 'Fouilleur misérable des ruines, jusqu’à 6 compagnons pas loin.', tactics: 'Mendie, ignore ou détrousse (1d10). Appelle les autres si ça tourne mal.', gear: 'Cuirs sales, couteaux de fortune.' },
  { id: 'iron-sights', name: 'Iron Sights', tier: 'Mook', cat: 'street', source: 'table', img: 'Stefan-kopinski-cp13-tyger-claws-solo.jpg',
    hp: 20, sp: 4, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2, initBonus: 2, cyber: ['Kerenzikov +2 initiative', 'Yeux infrarouge / UV'], estimated: true,
    weapons: [SMG(12, 9, true), w('Rippers', 'melee', '2d6', 11)],
    desc: 'Boostergang qui cherche la bagarre et rackette ceux qui détonnent.', tactics: 'Rapides (Kerenzikov) : frappent les premiers.', gear: 'Cuir, PM médiocre, Rippers, Neural Link.' },
  { id: 'smasher', name: 'Smash-head', tier: 'Mook', cat: 'street', source: 'table', img: 'Stefan-kopinski-cp26-animals-techie.jpg',
    hp: 20, sp: 0, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2,
    weapons: [LM(11, 'Couteau ou gourdin')],
    desc: 'Punk drogué en manque, sans armure, prêt à tout pour sa dose.', tactics: 'Rush en pleine rue sur ceux qui ne portent pas de couleurs.', gear: 'Couteaux, gourdins.' },
  { id: 'reckoner', name: 'Culte des Reckoners', tier: 'Mook', cat: 'street', source: 'table', img: 'Stefan-kopinski-cp10-voodoo-boys-solo.jpg',
    hp: 20, sp: 4, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2,
    weapons: [HP(12, true), LM(11), w('Poing américain', 'melee', '2d6', 9)],
    desc: 'Prêcheur de la fin des temps : le ciel rouge est un signe.', tactics: 'Si on les ignore, ils « font entrer la vérité » à coups de poing.', gear: 'Cuir, poings américains, couteaux.' },
  { id: 'syndicate-solo', name: 'Solo du syndicat', tier: 'Mook', cat: 'street', source: 'table', img: 'Solo Role Infobox CPRED.png',
    hp: 30, sp: 13, move: 3, ref: 7, dex: 4, body: 5, evasion: 6, brawl: 6, athletics: 8, resist: 5, cybertech: 2,
    weapons: [SG(10), VHP(10)],
    desc: 'Homme de main du syndicat Vilshenko qui décharge de la contrebande.', tactics: 'Élimine les témoins si l’opération est vue (1d10).', gear: 'Armorjack lourde, fusil à pompe.' },
  { id: 'veteran-solo', name: 'Solo vétéran', tier: 'Lieutenant', cat: 'street', source: 'table', img: 'Stefan-kopinski-cp04-6th-street-solo.jpg',
    hp: 40, sp: 13, move: 4, ref: 6, dex: 4, body: 7, evasion: 8, brawl: 8, athletics: 10, resist: 10, cybertech: 4, initBonus: 2, cyber: ['Kerenzikov +2 initiative'],
    weapons: [SG(8), VHP(8), MM(8)],
    desc: 'Chef d’équipe d’un syndicat criminel, calme et méthodique.', tactics: 'Coordonne ses solos, se replie avec la cargaison.', gear: 'Armorjack moyenne, bouclier pare-balles, Kerenzikov.' },
  { id: 'rocker', name: 'Rocker en tournée', tier: 'Civil', cat: 'civil', source: 'table', img: 'Rockerboy Role Infobox CPRED.png',
    hp: 20, sp: 4, move: 4, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 4, cybertech: 2,
    weapons: [VHP(12, true)], cyber: ['AudioVox'],
    desc: 'Rockerboy en route vers un concert, avec ses gardes du corps et son fixer.', tactics: 'Invite les PJ, ou envoie ses gardes « s’occuper » des suiveurs.', gear: 'Instruments, AudioVox, cuir.' },

  /* ---------- Trauma Team (p. 224) : un « nombre de combat » sert d'attaque et de défense ---------- */
  { id: 'tt-doctor', name: 'Trauma Team : médecin', tier: 'Lieutenant', cat: 'law', source: 'trauma', img: 'Medtech Role Infobox CPRED.png',
    hp: 20, sp: 11, move: 4, ref: 6, dex: 6, body: 4, evasion: 10, brawl: 10, athletics: 10, resist: 10, cybertech: 10,
    weapons: [HP(10)],
    desc: 'Medtech de la Trauma Team. Arrive en AV-4 en 1d6 rounds, en tête d’initiative.', tactics: 'Ne s’occupe que de l’assuré. Ne peut pas esquiver les balles.', gear: 'Armorjack légère, cryopompe, 2 airhypos de Rapidetox.' },
  { id: 'tt-medic', name: 'Trauma Team : assistant', tier: 'Mook', cat: 'law', source: 'trauma', img: 'Trauma Team OutfitM.png',
    hp: 25, sp: 7, move: 6, ref: 6, dex: 6, body: 6, evasion: 10, brawl: 10, athletics: 10, resist: 10, cybertech: 10,
    weapons: [],
    desc: 'Assistant médical avec cryopompe et bouclier pare-balles.', tactics: 'Couvre le médecin, met le patient en sac cryo.', gear: 'Kevlar, cryopompe, bouclier pare-balles.' },
  { id: 'tt-pilot', name: 'Trauma Team : pilote', tier: 'Mook', cat: 'law', source: 'trauma', img: 'CPRED Zara.jpg',
    hp: 25, sp: 7, move: 6, ref: 6, dex: 6, body: 6, evasion: 10, brawl: 10, athletics: 10, resist: 10, cybertech: 10,
    weapons: [VHP(10)],
    desc: 'Pilote de l’AV-4, armé d’une tourelle Helix sur le véhicule.', tactics: 'Reste à bord, prêt à décoller sous le feu.', gear: 'Kevlar, AV-4 avec Tsunami Arms Helix.' },
  { id: 'tt-security', name: 'Trauma Team : sécurité', tier: 'Lieutenant', cat: 'law', source: 'trauma', img: 'CP2077 Trauma Team concept.jpg',
    hp: 30, sp: 13, move: 4, ref: 6, dex: 6, body: 4, evasion: 10, brawl: 10, athletics: 10, resist: 10, cybertech: 2,
    weapons: [AR(10, 10)],
    desc: 'Gros bras de la Trauma Team (×2 par équipe), armorjack lourde.', tactics: 'Ouvre le feu sur quiconque menace l’assuré ou l’équipe.', gear: 'Armorjack lourde, fusil d’assaut.' },

  /* ---------- DLC Hardened Mooks ---------- */
  { id: 'h-bodyguard', name: 'Garde du corps endurci', tier: 'Mook', cat: 'corp', source: 'hmooks', img: 'Stefan-kopinski-cp22-the-mox-solo.jpg',
    hp: 40, sp: 11, move: 5, ref: 6, dex: 6, body: 7, evasion: 8, brawl: 13, athletics: 9, resist: 8, cybertech: 2,
    weapons: [SG(10, true)],
    desc: 'Garde du corps plus coriace que celui du livre, frappe fort à mains nues.', tactics: 'Encaisse et cogne (bagarre 3d6).', gear: 'Armorjack légère, balles slug ×25, radio.' },
  { id: 'h-boosterganger', name: 'Boosterganger endurci', tier: 'Mook', cat: 'street', source: 'hmooks', img: 'Stefan-kopinski-cp01-maelstrom-solo.jpg',
    hp: 30, sp: 4, move: 6, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 8, cybertech: 2, cyber: ['Black Lace ×1'],
    weapons: [VHP(12, true), w('Wolvers', 'melee', '3d6', 12)],
    desc: 'Ganger dopé au Black Lace, griffes Wolvers sorties.', tactics: 'Prend une dose et charge au corps à corps.', gear: 'Cuir, Wolvers, Techhair, téléphone jetable.' },
  { id: 'h-roadganger', name: 'Road Ganger endurci', tier: 'Mook', cat: 'nomad', source: 'hmooks', img: 'Stefan-kopinski-cp19-wraiths-solo.jpg', estimated: true,
    hp: 25, sp: 7, move: 5, ref: 6, dex: 6, body: 3, evasion: 11, brawl: 8, athletics: 8, resist: 5, cybertech: 4,
    weapons: [VHP(10, true), VHM(12, 'Arme de mêlée très lourde (médiocre)')],
    desc: 'Pillard agile des routes, difficile à toucher.', tactics: 'Esquive beaucoup, frappe lourd en mêlée.', gear: 'Kevlar, corde, lampe, prises d’interface.' },
  { id: 'h-operative', name: 'Agent de sécurité endurci', tier: 'Mook', cat: 'corp', source: 'hmooks', img: 'Ben-andrews-ben-andrews-arasaka-soldier-cyberpunk2077.jpg',
    hp: 30, sp: 11, move: 4, ref: 7, dex: 4, body: 5, evasion: 6, brawl: 8, athletics: 8, resist: 8, cybertech: 2,
    weapons: [AR(12, 14, true), VHP(12, true)],
    desc: 'Agent corpo mieux entraîné au tir automatique.', tactics: 'Feu de suppression en rafales.', gear: 'Armorjack légère, munitions de fusil ×40, radio.' },

  /* ---------- DLC Hardened Lieutenants ---------- */
  { id: 'h-netrunner', name: 'Netrunner endurci', tier: 'Lieutenant', cat: 'net', source: 'hlts', img: 'Stefan-kopinski-cp03-maelstrom-netrunner.jpg', estimated: true,
    hp: 40, sp: 11, move: 4, ref: 6, dex: 5, body: 7, evasion: 10, brawl: 6, athletics: 9, resist: 9, cybertech: 13,
    weapons: [VHP(12), SG(10, true)],
    desc: 'Netrunner de combat (Interface 4). Variante anti-personnel ou anti-programmes.', tactics: 'Anti-personnel : Banhammer, DeckKrash, Hellbolt ×2. Anti-programmes : Killer, Sword ×2, Speedy Gonzalvez ×2.', gear: 'Armorjack légère, cyberdeck, lunettes de virtualité.' },
  { id: 'h-reclaimer-lightning', name: 'Chef reclaimer « Éclair »', tier: 'Lieutenant', cat: 'nomad', source: 'hlts', img: 'Stefan-kopinski-cp05-6th-street-techie.jpg',
    hp: 40, sp: 11, move: 6, ref: 8, dex: 6, body: 5, evasion: 12, brawl: 8, athletics: 12, resist: 10, cybertech: 9, initBonus: 2, cyber: ['Kerenzikov +2 initiative'],
    weapons: [SG(14), HM(14)],
    desc: 'Chef de première ligne qui mène les mooks endurcis.', tactics: 'Fonce au contact, fusil à pompe puis arme lourde.', gear: 'Armorjack légère, slugs ×25, agent, Kerenzikov.' },
  { id: 'h-reclaimer-thunder', name: 'Chef reclaimer « Tonnerre »', tier: 'Lieutenant', cat: 'nomad', source: 'hlts', img: 'Stefan-kopinski-cp18-aldecaldos-netrunner.jpg',
    hp: 40, sp: 11, move: 6, ref: 8, dex: 4, body: 5, evasion: 12, brawl: 8, athletics: 12, resist: 10, cybertech: 9,
    weapons: [w('Lance-grenades escamotable', 'grenade', '6d6', 12), VHP(14), HM(14)],
    desc: 'Chef d’arrière-garde qui soutient ses mooks à la grenade.', tactics: 'Grenade perforante puis fumigène pour couvrir le repli.', gear: 'Armorjack légère, cyberbras (lance-grenades), tente de camp.' },
  { id: 'h-officer-raid', name: 'Officier de sécurité (raid)', tier: 'Lieutenant', cat: 'corp', source: 'hlts', img: 'Exec Role Infobox CPRED.png',
    hp: 40, sp: 11, move: 6, ref: 8, dex: 6, body: 4, evasion: 10, brawl: 12, athletics: 12, resist: 10, cybertech: 4,
    weapons: [AR(12, 12), w('Fusil à pompe sous le canon', 'shotgun', '5d6', 12), VHP(12)],
    desc: 'Officier d’intervention mobile, grappin et cyberjambes.', tactics: 'Grenade aveuglante, puis entrée en force.', gear: 'Armorjack légère, grenade aveuglante, grappin, 2 cyberjambes.' },
  { id: 'h-officer-siege', name: 'Officier de sécurité (siège)', tier: 'Lieutenant', cat: 'corp', source: 'hlts', img: 'Arasaka Soldier.png',
    hp: 40, sp: 13, move: 4, ref: 6, dex: 4, body: 7, evasion: 8, brawl: 10, athletics: 10, resist: 10, cybertech: 4,
    weapons: [HSMG(10, 12)],
    desc: 'Porte-bouclier des assauts lents (valeurs réduites par le bouclier).', tactics: 'Avance derrière le bouclier, lacrymogène ×2.', gear: 'Armorjack lourde, bouclier pare-balles, grenades lacrymogènes ×2, filtres nasaux.' },

  /* ---------- DLC Hardened Mini-Bosses ---------- */
  { id: 'h-assassin', name: 'Assassin Arasaka', tier: 'Mini-boss', cat: 'corp', source: 'hmb', img: 'Ben-andrews-ben-andrews-arasaka-soldier-cyberpunk2077.jpg', estimated: true,
    hp: 50, sp: 11, move: 8, ref: 8, dex: 8, body: 8, evasion: 16, brawl: 16, athletics: 10, resist: 16, cybertech: 4, sandevistan: true, cyber: ['Sandevistan', 'Yeux basse lumière / IR / UV'],
    weapons: [HM(17, 'Lame lourde (excellente)'), w('Arts martiaux', 'martial', '3d6', 16), VHP(14)],
    desc: 'Tueur rapproché sous Sandevistan, sort de la fumée.', tactics: 'Grenade fumigène, Sandevistan, puis lame sur la cible isolée.', gear: 'Armorjack légère, grenade fumigène, Neural Link.' },
  { id: 'h-exec-protection', name: 'Protection rapprochée', tier: 'Mini-boss', cat: 'corp', source: 'hmb', img: 'Solo Role Infobox CPRED.png', estimated: true,
    hp: 60, sp: 11, move: 5, ref: 8, dex: 8, body: 12, evasion: 14, brawl: 16, athletics: 10, resist: 12, cybertech: 8, cyber: ['Exosquelette Linear Frame Σ', 'Muscles greffés'],
    weapons: [w('Arts martiaux', 'martial', '4d6', 16), VHP(14)],
    desc: 'Garde du corps d’exécutif capable de tenir une porte fermée à lui seul.', tactics: 'Bloque l’accès au client, brise des membres à mains nues.', gear: 'Armorjack légère, agent, radio, Linear Frame Σ.' },
  { id: 'h-militech-vet', name: 'Vétéran Militech', tier: 'Mini-boss', cat: 'corp', source: 'hmb', img: 'Militech Soldier p1.png', estimated: true,
    hp: 55, sp: 11, move: 7, ref: 8, dex: 8, body: 10, evasion: 16, brawl: 16, athletics: 16, resist: 16, cybertech: 4, cyber: ['Muscles greffés', 'Black Lace ×4'],
    weapons: [AR(16, 14), w('Fusil à pompe sous le canon', 'shotgun', '5d6', 16), HP(16)],
    desc: 'Soldat aguerri chargé de munitions perforantes.', tactics: 'Munitions perforantes contre les armures lourdes, Black Lace si blessé.', gear: 'Armorjack légère, munitions AP (pistolet, fusil, slugs) ×10.' },
  { id: 'h-outrider', name: 'Outrider endurci', tier: 'Mini-boss', cat: 'nomad', source: 'hmb', img: 'Nomad Set F.png',
    hp: 50, sp: 11, move: 6, ref: 8, dex: 8, body: 8, evasion: 16, brawl: 16, athletics: 10, resist: 16, cybertech: 5, scope: true, cyber: ['Lunette +1 tir visé', 'Ouïe amplifiée'],
    weapons: [AR(16, 16, false), HM(17, 'Arme lourde (excellente)')],
    desc: 'Cavalier nomade qui tient la route et l’eau (moto blindée, jet-ski).', tactics: 'Tir automatique au chargeur tambour depuis sa moto.', gear: 'Armorjack légère, munitions ×100, traceurs, moto blindée avec NOS.' },
  { id: 'h-pyro', name: 'Pyro endurci', tier: 'Mini-boss', cat: 'street', source: 'hmb', img: 'Stefan-kopinski-cp86-scavengers-techie.jpg',
    hp: 50, sp: 11, move: 6, ref: 8, dex: 8, body: 8, evasion: 16, brawl: 16, athletics: 10, resist: 16, cybertech: 16,
    weapons: [w('Lance-flammes (excellent)', 'shotgun', '3d6', 17), w('Lance-roquettes (médiocre)', 'rocket', '8d6', 16)],
    desc: 'Ingénieur pyromane qui fabrique ses propres armes (Maker 2).', tactics: 'Roquette incendiaire d’ouverture, puis lance-flammes.', gear: 'Armorjack légère, roquette incendiaire, synthcoke ×4, support d’épaule.' },
  { id: 'h-sniper', name: 'Sniper endurci', tier: 'Mini-boss', cat: 'corp', source: 'hmb', img: 'Stefan-kopinski-cp20-wraiths-techie.jpg', estimated: true,
    hp: 45, sp: 11, move: 6, ref: 8, dex: 8, body: 6, evasion: 16, brawl: 10, athletics: 10, resist: 12, cybertech: 4, scope: true, cyber: ['Lunette +1 tir visé', 'Yeux basse lumière / IR / UV'],
    weapons: [w('Fusil de précision (excellent)', 'sniper', '5d6', 17), VHP(12)],
    desc: 'Tireur patient qui tue une fois puis disparaît (Discrétion 16).', tactics: 'Tir visé à la tête de très loin, puis change de toit.', gear: 'Armorjack légère, munitions perforantes ×16.' },

  /* ---------- Gangs et forces de Night City (adaptations Cyberpunk 2077) ---------- */
  { id: 'maelstrom', name: 'Maelstrom', tier: 'Mook', cat: 'street', source: 'cp2077', img: 'Stefan-kopinski-cp01-maelstrom-solo.jpg',
    hp: 30, sp: 11, move: 6, ref: 6, dex: 5, body: 4, evasion: 7, brawl: 9, athletics: 9, resist: 8, cybertech: 2, cyber: ['Armure sous-cutanée', 'Optiques Maelstrom'],
    weapons: [VHP(12), SG(10, true), w('Wolvers', 'melee', '3d6', 12)],
    desc: 'Accros au chrome de Northside, à moitié machines (profil : boosterganger endurci).', tactics: 'Assaut brutal, aucun respect pour la vie humaine.', gear: 'Armure sous-cutanée, Wolvers, Black Lace.' },
  { id: 'tyger-claws', name: 'Tyger Claws', tier: 'Mook', cat: 'street', source: 'cp2077', img: 'Stefan-kopinski-cp14-tyger-claws-techie.jpg',
    hp: 30, sp: 7, move: 6, ref: 7, dex: 6, body: 4, evasion: 9, brawl: 9, athletics: 9, resist: 8, cybertech: 2, initBonus: 2, cyber: ['Kerenzikov +2 initiative'],
    weapons: [HM(12, 'Katana'), SMG(12, 12)],
    desc: 'Yakuza de rue de Japantown, katanas et motos (profil : boosterganger endurci).', tactics: 'Kerenzikov : ils frappent en premier, lame au contact.', gear: 'Kevlar, katana, PM, tatouages lumineux.' },
  { id: 'valentinos', name: 'Valentinos', tier: 'Mook', cat: 'street', source: 'cp2077', img: 'Stefan-kopinski-cp07-valentinos-solo.jpg',
    hp: 30, sp: 7, move: 5, ref: 7, dex: 5, body: 5, evasion: 7, brawl: 9, athletics: 9, resist: 8, cybertech: 2,
    weapons: [VHP(12), MM(10, 'Couteau')],
    desc: 'Gang de Heywood, honneur, famille et pistolets plaqués or (profil : agent endurci).', tactics: 'Ne lâche jamais un frère, se venge toujours.', gear: 'Kevlar, pistolet très lourd personnalisé, chapelet.' },
  { id: '6th-street', name: '6th Street', tier: 'Mook', cat: 'street', source: 'cp2077', img: 'Stefan-kopinski-cp04-6th-street-solo.jpg',
    hp: 30, sp: 11, move: 4, ref: 7, dex: 4, body: 5, evasion: 6, brawl: 8, athletics: 8, resist: 8, cybertech: 2,
    weapons: [AR(12, 14), VHP(12)],
    desc: 'Milice d’anciens militaires devenue gang (profil : agent de sécurité endurci).', tactics: 'Tactique militaire : couverture, tirs de suppression.', gear: 'Armorjack légère, fusil d’assaut, drapeau américain.' },
  { id: 'animals', name: 'Animals', tier: 'Mook', cat: 'street', source: 'cp2077', img: 'Stefan-kopinski-cp25-animals-solo.jpg',
    hp: 40, sp: 7, move: 5, ref: 6, dex: 6, body: 10, evasion: 8, brawl: 15, athletics: 12, resist: 10, cybertech: 2, cyber: ['Muscles greffés', 'Stimulants'],
    weapons: [w('Bras de gorille', 'melee', '4d6', 13)],
    desc: 'Brutes gonflées aux hormones de Pacifica (profil : garde du corps endurci, CORPS 10).', tactics: 'Charge au corps à corps, défonce les couverts légers.', gear: 'Kevlar, stimulants, bras de gorille.' },
  { id: 'voodoo-boys', name: 'Voodoo Boys', tier: 'Lieutenant', cat: 'net', source: 'cp2077', img: 'Stefan-kopinski-cp10-voodoo-boys-netrunner.jpg',
    hp: 40, sp: 11, move: 4, ref: 6, dex: 5, body: 7, evasion: 10, brawl: 6, athletics: 9, resist: 9, cybertech: 13,
    weapons: [VHP(12)],
    desc: 'Netrunners haïtiens de Pacifica, obsédés par l’au-delà du Blackwall (profil : netrunner endurci).', tactics: 'Grillent les cyberyeux et le Neural Link avant le contact.', gear: 'Armorjack légère, cyberdeck, prises d’interface.' },
  { id: 'scavengers', name: 'Scavengers', tier: 'Mook', cat: 'street', source: 'cp2077', img: 'Stefan-kopinski-cp86-scavengers-techie.jpg',
    hp: 30, sp: 7, move: 5, ref: 6, dex: 5, body: 5, evasion: 7, brawl: 9, athletics: 9, resist: 8, cybertech: 8,
    weapons: [SG(10, true), MM(11, 'Machette')],
    desc: 'Trafiquants d’organes et d’implants volés (profil : boosterganger endurci).', tactics: 'Visent à neutraliser, pas à tuer : la marchandise doit rester fraîche.', gear: 'Kevlar, sédatifs, outils de charcutier.' },
  { id: 'wraiths', name: 'Wraiths', tier: 'Mook', cat: 'nomad', source: 'cp2077', img: 'Stefan-kopinski-cp19-wraiths-solo.jpg',
    hp: 25, sp: 7, move: 5, ref: 6, dex: 6, body: 4, evasion: 11, brawl: 8, athletics: 8, resist: 6, cybertech: 4,
    weapons: [SG(10), VHM(12, 'Masse lourde')],
    desc: 'Raiders des Badlands, anciens nomades sans clan (profil : road ganger endurci).', tactics: 'Embuscades sur la route, pick-ups armés.', gear: 'Kevlar, véhicule de raid.' },
  { id: 'aldecaldos', name: 'Aldecaldos', tier: 'Mook', cat: 'nomad', source: 'cp2077', img: 'Stefan-kopinski-cp18-aldecaldos-netrunner.jpg',
    hp: 25, sp: 7, move: 5, ref: 6, dex: 6, body: 4, evasion: 11, brawl: 8, athletics: 8, resist: 6, cybertech: 6,
    weapons: [VHP(10), w('Arbalète', 'bow', '4d6', 10), LM(10)],
    desc: 'Clan nomade solidaire, contrebandiers et mécanos (profil : road ganger endurci).', tactics: 'Défendent la famille, négocient d’abord.', gear: 'Kevlar, outils, véhicules du clan.' },
  { id: 'mox', name: 'The Mox', tier: 'Mook', cat: 'street', source: 'cp2077', img: 'Stefan-kopinski-cp23-the-mox-techie.jpg',
    hp: 30, sp: 7, move: 5, ref: 6, dex: 6, body: 5, evasion: 8, brawl: 11, athletics: 9, resist: 8, cybertech: 2,
    weapons: [HM(11, 'Batte de baseball'), HP(10)],
    desc: 'Protecteurs des travailleurs du sexe de Lizzie’s Bar (profil : garde du corps endurci).', tactics: 'Défendent les leurs, battes et pistolets.', gear: 'Kevlar, batte, couleurs fluo.' },
  { id: 'arasaka-soldier', name: 'Soldat Arasaka', tier: 'Mook', cat: 'corp', source: 'cp2077', img: 'Arasaka M&F Troops.png',
    hp: 30, sp: 13, move: 4, ref: 7, dex: 4, body: 5, evasion: 6, brawl: 8, athletics: 8, resist: 8, cybertech: 2,
    weapons: [AR(12, 14), VHP(12)],
    desc: 'Troupe d’élite corpo, armorjack lourde (profil : agent de sécurité endurci).', tactics: 'Équipe de 4, ordres stricts, appui de netrunner.', gear: 'Armorjack lourde, grenade aveuglante.' },
  { id: 'maxtac', name: 'MaxTac', tier: 'Mini-boss', cat: 'law', source: 'cp2077', img: 'ConceptArt MAXTACHelmet CDPR.jpg',
    hp: 55, sp: 15, move: 7, ref: 8, dex: 8, body: 10, evasion: 16, brawl: 16, athletics: 16, resist: 16, cybertech: 4, initBonus: 2, cyber: ['Kerenzikov +2 initiative', 'Muscles greffés'],
    weapons: [AR(16, 16), SG(16), VHP(16)],
    desc: 'Psycho Squad du NCPD, envoyée contre les cyberpsychos (profil : vétéran Militech, armure de tireur d’élite).', tactics: 'Arrive en AV, encercle, neutralise sans sommation.', gear: 'Armure métalgear légère (PA 15), munitions perforantes.' },

  /* ---------- DLC Everyday People : civils (bases d'attaque estimées, le DLC ne les donne pas) ---------- */
  ...[
    ['bartender', 'Barman', 'Hometown Deli Bartender CP2077.jpg', 30, 4, 4, 6, 8, 10, 2, [MP(8, true), LM(8)], 'Connaît les habitudes et les ragots des habitués.', 'Cyberaudio (atténuateur), agent, outils de bar.'],
    ['bouncer', 'Videur', 'Stefan-kopinski-cp08-valentinos-techie.jpg', 35, 7, 7, 8, 7, 8, 2, [w('Matraque électrique', 'melee', '2d6', 10)], 'Décide qui entre au club.', 'Kevlar, cyberaudio radio, agent.'],
    ['busker', 'Musicien de rue', 'Rockerboy Role Infobox CPRED.png', 30, 7, 4, 10, 6, 8, 2, [HP(8, true), LM(8)], 'Joue au coin de la rue pour quelques pièces.', 'Fils EMP, Techhair, agent.'],
    ['construction', 'Ouvrier du bâtiment', 'Street Kid Set M.png', 35, 4, 7, 8, 8, 8, 10, [MM(10, 'Outil lourd (médiocre)')], 'Construit le skyline de Night City pour Zhirafa.', 'Casque Kevlar (PA 7 tête), prises d’interface, techtool.', 7],
    ['researcher', 'Chercheur corpo', 'Corpo Set F.png', 20, 7, 4, 6, 6, 6, 2, [MP(8, true)], 'Fouineur de données qui soutient un projet corpo.', 'Kevlar, cyberdeck sans programmes, badge corpo.'],
    ['dealmaker', 'Revendeur de rue', 'Fixer Role Infobox CPRED.png', 30, 7, 4, 10, 6, 8, 2, [HP(10, true)], 'Fixer de trottoir : marchandise volée, drogues, infos.', 'Kevlar, agent interne, Chyron, 2 téléphones jetables.'],
    ['glitterkid', 'Glitterkid', 'Corpo-Rat Set M.png', 25, 7, 4, 8, 6, 8, 2, [MM(8)], 'Enfant de corpo en quête de sensations.', 'Kevlar, Blue Glass ×2, carte Trauma Team Silver.'],
    ['graffiti', 'Graffeur', 'Street Kid Set F.png', 25, 4, 4, 10, 8, 8, 8, [HM(8, 'Barre à mine (médiocre)')], 'Tague les tours, parfois au péril de sa vie.', 'Cuir, cybereye MicroOptique, tatouage lumineux.'],
    ['gardener', 'Jardinier urbain', null, 25, 4, 4, 8, 6, 8, 8, [MP(8, true)], 'Défend ses cultures depuis une attaque de Continental Brands.', 'Cuir, anti-éblouissement, biomoniteur.'],
    ['laborer', 'Manœuvre', null, 30, 4, 7, 8, 8, 8, 8, [HM(8, 'Outil lourd (médiocre)')], 'Ouvrier payé à l’heure qui fait tourner la ville.', 'Cuir, filtres nasaux, liants de toxines.'],
    ['cook', 'Cuistot de food truck', null, 25, 4, 7, 8, 8, 10, 8, [HM(8, 'Hachoir')], 'Prépare des repas bon marché au Kibble et au SCOP.', 'Cuir, socle de puces.'],
    ['neighborhood-tech', 'Tech de quartier', 'Tech Role Infobox CPRED.png', 25, 4, 4, 8, 6, 6, 12, [HM(8, 'Clé lourde (médiocre)')], 'Répare ce que les grandes surfaces refusent de réparer.', 'Cuir, main-outil, MicroOptique.'],
    ['paramedic', 'Ambulancier', 'Medtech Role Infobox CPRED.png', 30, 7, 4, 8, 6, 10, 10, [HP(8, true), LM(8)], 'Medtech de l’ambulance REO Meatwagon.', 'Kevlar, main-outil, sac médical, masque anti-smog.'],
    ['street-scavver', 'Chiffonnier', 'Stefan-kopinski-cp87-scavengers-netrunner.jpg', 30, 4, 4, 10, 10, 6, 10, [HM(8, 'Barre lourde (médiocre)')], 'Fouille les poubelles et revend ce qu’il trouve.', 'Cuir, téléphone jetable, techtool, bric-à-brac.'],
    ['writer', 'Journaliste screamsheet', 'Media Role Infobox CPRED.png', 25, 7, 4, 8, 6, 8, 2, [MP(8, true)], 'Pigiste qui court après son quota d’articles.', 'Kevlar, enregistreur audio, jumelles, scanner radio.'],
    ['guard', 'Agent de gardiennage', 'Lawman Role Infobox CPRED.png', 35, 7, 7, 10, 8, 8, 2, [HP(10, true), HM(10, 'Matraque lourde (médiocre)')], 'Garde peu formé qui éloigne les intrus.', 'Kevlar, muscles greffés, radio, biomoniteur.'],
    ['clerk', 'Employé de bodega', null, 25, 4, 4, 6, 6, 6, 2, [LM(8)], 'Vendeur blasé d’une bodega ou d’un Oasis.', 'Cuir, fils EMP, masque anti-smog.'],
    ['streetrat', 'Gamin des rues', 'Street Kid Set M.png', 20, 4, 4, 8, 8, 6, 6, [MM(8, 'Couteau (médiocre)')], 'Survivant qui vend un tuyau pour quelques eddies.', 'Cuir, Blue Glass, kit de crochetage, techtool.'],
    ['taxi', 'Chauffeur de taxi', null, 30, 7, 7, 8, 6, 8, 8, [VHP(8, true)], 'Vous fait la conversation tout le long du trajet.', 'Kevlar, voiture compacte avec centre de communication.'],
    ['wage-slave', 'Employé de bureau', 'Corpo Set M CP2077.png', 25, 7, 4, 6, 6, 6, 2, [MP(8, true)], 'Tient au Boost pour finir son rapport.', 'Kevlar, Boost ×2, badge corpo, cybereye Virtuality.'],
  ].map(([id, name, img, hp, sp, body, evasion, athletics, resist, cybertech, weapons, desc, gear, sph]) => ({
    id: `ev-${id}`, name, tier: 'Civil', cat: 'civil', source: 'everyday', img, estimated: true,
    hp, sp, ...(sph ? { sph } : {}), move: 4, ref: 5, dex: 5, body, evasion, brawl: 8, athletics, resist, cybertech, weapons,
    desc, tactics: 'Civil : fuit ou se rend, sauf s’il défend son gagne-pain.', gear,
  })),
];

for (const p of BESTIARY) p.image = p.img ? WIKI_IMAGES[p.img] || '' : '';

export const bestiaryById = id => BESTIARY.find(p => p.id === id) || null;

/**
 * Rencontres prêtes à déployer. `n` : nombre fixe, ou 'players' (= nombre de joueurs), 'half' (moitié),
 * 'minus1' / 'minus2' (joueurs − 1 / − 2), minimum 1.
 */
export const ENCOUNTERS = [
  { id: 'local-law', name: 'Contrôle NCPD', when: 'Jour', d100: '01-05', source: 'table', text: 'Contrôle d’identité ; si on discute, 3 agents de renfort.', members: [{ id: 'ncpd-patrol', n: 'half' }] },
  { id: 'corp-guards', name: 'Patrouille corpo', when: 'Jour', d100: '06-11', source: 'table', text: 'Gardes qui ne veulent personne dans le secteur.', members: [{ id: 'corp-guard', n: 'players' }] },
  { id: 'techs', name: 'Techs au travail', when: 'Jour', d100: '12-13', source: 'table', text: 'Techs qui chargent un AV-4 ou réparent un réseau.', members: [{ id: 'field-tech', n: 'half' }] },
  { id: 'pi', name: 'Détective privé', when: 'Jour', d100: '14-17', source: 'table', text: 'Un privé qui file quelqu’un ou cuisine un indic.', members: [{ id: 'private-eye', n: 1 }] },
  { id: 'corporates', name: 'Corpos suivis par des gangers', when: 'Jour', d100: '18-20', source: 'table', text: 'Des corpos cherchent un taxi, suivis par des voleurs.', members: [{ id: 'corporate', n: 'players' }, { id: 'boosterganger', n: 'players' }] },
  { id: 'locals', name: 'Racket de quartier', when: 'Jour', d100: '21-27', source: 'table', text: 'Deux habitants rackettés par la Red Chrome Legion.', members: [{ id: 'local', n: 2 }, { id: 'red-chrome', n: 'players' }] },
  { id: 'reclaimers', name: 'Reclaimers', when: 'Jour', d100: '28-32', source: 'table', text: 'Des reclaimers raccordent un immeuble abandonné au réseau.', members: [{ id: 'reclaimer', n: 1 }, { id: 'roadganger', n: 'minus2' }] },
  { id: 'trauma', name: 'Trauma Team en intervention', when: 'Jour', d100: '42-46', source: 'trauma', text: 'L’AV-4 se pose au milieu d’une fusillade récente.', members: [{ id: 'tt-doctor', n: 1 }, { id: 'tt-medic', n: 1 }, { id: 'tt-pilot', n: 1 }, { id: 'tt-security', n: 2 }] },
  { id: 'scavvers', name: 'Scavvers', when: 'Jour', d100: '47-57', source: 'table', text: 'Fouilleurs des ruines, jusqu’à 6 autres à proximité.', members: [{ id: 'scavver', n: 'players' }] },
  { id: 'nomads', name: 'Nomades éméchés', when: 'Jour', d100: '58-63', source: 'table', text: 'Nomades ivres qui cherchent la bagarre.', members: [{ id: 'roadganger', n: 'players' }] },
  { id: 'boosters', name: 'Boostergang (Piranhas)', when: 'Jour', d100: '64-70', source: 'table', text: 'Punks qui dépouillent ceux qui ont l’air faciles.', members: [{ id: 'boosterganger', n: 'players' }] },
  { id: 'punks', name: 'Smash-heads', when: 'Jour', d100: '71-76', source: 'table', text: 'Drogués en manque qui chargent sans réfléchir.', members: [{ id: 'smasher', n: 'players' }] },
  { id: 'cult', name: 'Culte des Reckoners', when: 'Jour', d100: '77-82', source: 'table', text: 'Prêcheurs de la fin des temps qui deviennent violents.', members: [{ id: 'reckoner', n: 'players' }] },
  { id: 'iron-sights', name: 'Iron Sights', when: 'Jour', d100: '89-94', source: 'table', text: 'Boostergang qui veut la bagarre.', members: [{ id: 'iron-sights', n: 'players' }] },
  { id: 'major-criminal', name: 'Syndicat Vilshenko', when: 'Jour', d100: '95-00', source: 'table', text: 'Déchargement de contrebande : pas de témoins.', members: [{ id: 'veteran-solo', n: 1 }, { id: 'syndicate-solo', n: 'minus2' }] },
  { id: 'city-police', name: 'Police de la ville', when: 'Soir', d100: '01-05', source: 'table', text: 'Patrouille en armorjack, renforts de 3 agents si on discute.', members: [{ id: 'officer', n: 'half' }] },
  { id: 'night-guards', name: 'Gardes corpo de nuit', when: 'Soir', d100: '06-11', source: 'table', text: 'Gardes en armorjack lourde, PM lourds.', members: [{ id: 'corp-guard-night', n: 'players' }] },
  { id: 'corp-techs', name: 'Techs corpo escortés', when: 'Soir', d100: '12-13', source: 'table', text: 'Techs corpo et leurs gardes du corps lourdement armés.', members: [{ id: 'field-tech', n: 'half' }, { id: 'bodyguard', n: 'half' }] },
  { id: 'rockers', name: 'Rockers en tournée', when: 'Soir', d100: '21-25', source: 'table', text: 'Rockers, leurs solos et leur fixer en route vers un concert.', members: [{ id: 'rocker', n: 'minus1' }, { id: 'bodyguard', n: 'half' }] },
  { id: 'medias', name: 'Équipe média en planque', when: 'Soir', d100: '26-30', source: 'table', text: 'Un duo caméra / journaliste repéré par son sujet.', members: [{ id: 'media-crew', n: 2 }] },
  { id: 'psycho', name: 'Alerte cyberpsycho', when: 'Spécial', source: 'core', text: 'Un cyberpsycho en pleine crise. MaxTac arrive en 1d10 rounds.', members: [{ id: 'cyberpsycho', n: 1 }, { id: 'local', n: 2 }] },
  { id: 'maxtac', name: 'Intervention MaxTac', when: 'Spécial', source: 'cp2077', text: 'La Psycho Squad débarque : personne ne discute.', members: [{ id: 'maxtac', n: 'half' }] },
  { id: 'maelstrom', name: 'Embuscade Maelstrom', when: 'Gang', source: 'cp2077', text: 'Gangers chromés dans une usine de Northside.', members: [{ id: 'maelstrom', n: 'players' }, { id: 'h-netrunner', n: 1 }] },
  { id: 'tyger-claws', name: 'Tyger Claws', when: 'Gang', source: 'cp2077', text: 'Racket à Japantown, katanas au clair.', members: [{ id: 'tyger-claws', n: 'players' }] },
  { id: 'valentinos', name: 'Valentinos', when: 'Gang', source: 'cp2077', text: 'Vendetta à Heywood.', members: [{ id: 'valentinos', n: 'players' }] },
  { id: '6th-street', name: 'Barrage 6th Street', when: 'Gang', source: 'cp2077', text: 'Point de contrôle de la milice.', members: [{ id: '6th-street', n: 'players' }, { id: 'veteran-solo', n: 1 }] },
  { id: 'animals', name: 'Animals', when: 'Gang', source: 'cp2077', text: 'Brutes de Pacifica, corps à corps garanti.', members: [{ id: 'animals', n: 'players' }] },
  { id: 'voodoo', name: 'Voodoo Boys', when: 'Gang', source: 'cp2077', text: 'Netrunners de Pacifica protégés par leurs gardes.', members: [{ id: 'voodoo-boys', n: 'half' }, { id: 'h-bodyguard', n: 'half' }] },
  { id: 'scavengers', name: 'Repaire de Scavengers', when: 'Gang', source: 'cp2077', text: 'Charcutiers d’implants et leurs prisonniers.', members: [{ id: 'scavengers', n: 'players' }, { id: 'pyro', n: 1 }] },
  { id: 'wraiths', name: 'Raid des Wraiths', when: 'Gang', source: 'cp2077', text: 'Embuscade sur une route des Badlands.', members: [{ id: 'wraiths', n: 'players' }, { id: 'outrider', n: 1 }] },
  { id: 'arasaka', name: 'Escouade Arasaka', when: 'Corpo', source: 'cp2077', text: 'Équipe d’élite avec netrunner et sniper.', members: [{ id: 'arasaka-soldier', n: 'players' }, { id: 'netrunner', n: 1 }, { id: 'h-sniper', n: 1 }] },
  { id: 'exec', name: 'Exécutif sous protection', when: 'Corpo', source: 'hmb', text: 'Un cadre, sa protection rapprochée et ses gardes.', members: [{ id: 'corporate', n: 1 }, { id: 'h-exec-protection', n: 1 }, { id: 'h-bodyguard', n: 'half' }] },
  { id: 'hardened-raid', name: 'Raid de sécurité', when: 'Corpo', source: 'hlts', text: 'Officier de raid et agents endurcis.', members: [{ id: 'h-officer-raid', n: 1 }, { id: 'h-operative', n: 'players' }] },
];

/** Nombre d'exemplaires d'un membre de rencontre selon le nombre de joueurs. */
export function countFor(n, players) {
  const p = Math.max(1, Math.trunc(players) || 1);
  if (typeof n === 'number') return Math.max(1, n);
  if (n === 'half') return Math.max(1, Math.ceil(p / 2));
  if (n === 'minus1') return Math.max(1, p - 1);
  if (n === 'minus2') return Math.max(1, p - 2);
  return p;
}

export const encounterById = id => ENCOUNTERS.find(e => e.id === id) || null;

/** Liste à plat des PNJ d'une rencontre : [{ id, label }]. */
export function encounterRoster(encounter, players) {
  const out = [];
  for (const m of encounter?.members || []) {
    const p = bestiaryById(m.id);
    if (!p) continue;
    const n = countFor(m.n, players);
    for (let i = 1; i <= n; i++) out.push({ id: p.id, label: n > 1 ? `${p.name} ${i}` : p.name });
  }
  return out;
}

export const countLabel = n => (typeof n === 'number' ? `×${n}` : { players: '× joueurs', half: '× ½ joueurs', minus1: '× joueurs − 1', minus2: '× joueurs − 2' }[n] || '');

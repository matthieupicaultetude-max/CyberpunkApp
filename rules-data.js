// Aide-mémoire Cyberpunk RED : version ultra condensée des règles de base,
// rédigée en français à partir du livre de base (chapitres Getting It Done, Friday Night Firefight,
// Netrunning, Trauma Team et Putting the Cyber into the Punk).

export const rangeBands = ['0–6', '7–12', '13–25', '26–50', '51–100', '101–200', '201–400', '401–800'];

export const rangeTable = [
  ['Pistolet', [13, 15, 20, 25, 30, 30, null, null]],
  ['Pistolet-mitrailleur (SMG)', [15, 13, 15, 20, 25, 25, 30, null]],
  ['Fusil à pompe (balle)', [13, 15, 20, 25, 30, 35, null, null]],
  ['Fusil d’assaut', [17, 16, 15, 13, 15, 20, 25, 30]],
  ['Fusil de précision', [30, 25, 25, 20, 15, 16, 17, 20]],
  ['Arcs et arbalètes', [15, 13, 15, 17, 20, 22, null, null]],
  ['Lance-grenades', [16, 15, 15, 17, 20, 22, 25, null]],
  ['Lance-roquettes', [17, 16, 15, 15, 20, 20, 25, 30]],
];

export const autofireTable = [
  ['SMG (tir auto, max ×3)', [20, 17, 20, 25, 30, null, null, null]],
  ['Fusil d’assaut (tir auto, max ×4)', [22, 20, 17, 20, 25, null, null, null]],
];

// Chaque entrée : titre + lignes. Une ligne commençant par « • » est une puce,
// « Titre : texte » met le titre en gras.
export const ruleSections = [
  {
    id: 'tests',
    title: 'Tests de compétence',
    entries: [
      ['Le jet', [
        'CARACTÉRISTIQUE + Compétence + 1d10 contre une Difficulté (DD) ou contre le jet adverse. Il faut dépasser le DD. En cas d’égalité, le défenseur gagne.',
        'Sans la compétence : CARACTÉRISTIQUE + 1d10 seulement.',
      ]],
      ['Difficultés (DD)', [
        '• Simple 9 · Courant 13 · Difficile 15 · Professionnel 17',
        '• Héroïque 21 · Incroyable 24 · Légendaire 29',
      ]],
      ['Critiques', [
        'Réussite critique : un 10 naturel, on relance 1d10 et on l’ajoute (une seule fois).',
        'Échec critique : un 1 naturel, on relance 1d10 et on le retranche (une seule fois).',
      ]],
      ['Modificateurs (−2 chacun, cumulables)', [
        'Obscurité, première fois, tâche complexe, pas les bons outils, mauvaise nuit, stress extrême, épuisement, ivresse ou sédation, agir discrètement, fumée ou obscurité gênant la tâche.',
      ]],
      ['Bonus', [
        'Compétence complémentaire : +1 si un jet lié réussi aide (non cumulable, une seule fois).',
        'Prendre son temps : +1 en prenant 4 fois plus de temps.',
        'Réessayer : seulement si les chances se sont améliorées (temps, outil, aide).',
      ]],
      ['Chance', [
        'Avant le jet, dépensez des points de votre réserve de CHANCE : +1 par point. La réserve se recharge à chaque séance.',
      ]],
    ],
  },
  {
    id: 'tour',
    title: 'Tour de combat',
    entries: [
      ['Initiative', [
        'RÉF + 1d10, dans l’ordre décroissant. En cas d’égalité, on relance. Un round dure environ 3 secondes.',
      ]],
      ['À votre tour', [
        '1 action de mouvement + 1 action.',
        'Mouvement : MOUV × 2 m (ou MOUV cases de 2 m).',
      ]],
      ['Actions courantes', [
        '• Attaquer (mêlée ou distance) · Courir (second mouvement) · Se relever (si à terre)',
        '• Saisir / lutter · Lancer · Recharger · Stabiliser un blessé · Utiliser une compétence ou un objet',
        '• Retarder son action · Monter dans un véhicule ou le démarrer · Actions NET (netrunner)',
      ]],
    ],
  },
  {
    id: 'distance',
    title: 'Combat à distance',
    entries: [
      ['Attaque', [
        'RÉF + compétence d’arme + 1d10 contre le DD de portée (tableau ci-dessous).',
        'Une cible avec RÉF 8 ou plus peut esquiver à la place : DEX + Esquive + 1d10.',
      ]],
      ['Tir visé', [
        'Toute l’action, cadence 1 maximum, −8 au jet (arme à distance ou de mêlée).',
        '• Tête : les dégâts qui passent l’armure de tête sont doublés.',
        '• Objet tenu : si au moins 1 point passe l’armure, la cible lâche l’objet.',
        '• Jambe : la cible subit en plus la blessure critique Jambe cassée.',
      ]],
      ['Tir automatique', [
        'Coûte une action et 10 balles, avec la compétence Tir automatique et le tableau dédié. En cas de touche : 2d6 × la marge de réussite (max ×3 pour un SMG, ×4 pour un fusil d’assaut). Pas de tir visé.',
      ]],
      ['Tir de suppression', [
        'Coûte une action et 10 balles. Tous ceux à 25 m, hors couvert et en vue, font VOL + Concentration + 1d10 contre votre RÉF + Tir automatique + 1d10. En cas d’échec, ils doivent se mettre à couvert avec leur prochain mouvement.',
      ]],
      ['Fusil à pompe (cartouches)', [
        'Une attaque contre DD 13 : toutes les cibles devant vous à 6 m subissent 3d6, avec un seul jet de dégâts.',
      ]],
      ['Explosifs', [
        'Zone de 10 × 10 m centrée sur la case visée, un seul jet de dégâts. En cas d’échec, le MJ place l’impact dans la zone. Une cible avec RÉF 8 ou plus peut tenter d’esquiver la zone.',
      ]],
    ],
    table: 'range',
  },
  {
    id: 'melee',
    title: 'Mêlée et bagarre',
    entries: [
      ['Attaque', [
        'DEX + Armes de mêlée, Bagarre ou Arts martiaux + 1d10 contre DEX + Esquive + 1d10 du défenseur. Allonge : 2 m.',
        'Cadence 2 : deux frappes par action d’attaque, sauf avec une arme très lourde.',
      ]],
      ['Armes de mêlée', [
        '• Légère 1d6 · Moyenne 2d6 · Lourde 3d6 · Très lourde 4d6',
        'Elles ignorent la moitié de l’armure (arrondi au supérieur). Avec CORPS 8 ou plus, on peut manier une arme à deux mains d’une seule main.',
      ]],
      ['Bagarre (dégâts selon le CORPS)', [
        '• CORPS 4 ou moins : 1d6 · 5–6 : 2d6 · 7–10 : 3d6 · 11 et plus : 4d6',
        'Avec un cyberbras, au moins 2d6. Les coups de poing n’ignorent pas l’armure.',
      ]],
      ['Lutte', [
        'Saisir : Bagarre opposée. Ensuite, on peut étrangler la cible (dégâts de bagarre) ou la projeter au sol, voire s’en servir de bouclier humain.',
      ]],
    ],
  },
  {
    id: 'armure',
    title: 'Dégâts et armure',
    entries: [
      ['Encaisser', [
        '1. L’attaquant lance les dégâts.',
        '2. On soustrait le PA (pouvoir d’arrêt) de l’armure de la zone touchée (le corps, sauf tir visé à la tête), puis le reste est retiré des PV.',
        '3. Si des dégâts passent, l’armure de cette zone perd 1 PA (ablation) jusqu’à réparation.',
      ]],
      ['Armures (PA · malus)', [
        '• Cuir 4 · Kevlar 7 · Armorjack léger 11 · Combinaison Bodyweight 11',
        '• Armorjack moyen 12 (−2 RÉF/DEX/MOUV) · Armorjack lourd 13 (−2)',
        '• Flak 15 (−4) · Metalgear 18 (−4)',
      ]],
      ['Couvert', [
        'Derrière un couvert, on ne peut pas être touché tant qu’il tient. Le couvert a ses propres PV selon le matériau et l’épaisseur (table du livre), et il est détruit quand ils tombent à 0.',
      ]],
    ],
  },
  {
    id: 'blessures',
    title: 'Blessures et mort',
    entries: [
      ['États de blessure', [
        '• Légèrement blessé (PV < max) : aucun effet. Stabilisation DD 10.',
        '• Gravement blessé (PV < moitié, arrondi sup.) : −2 à toutes les actions. Stabilisation DD 13.',
        '• Mortellement blessé (PV < 1) : −4 aux actions, −6 MOUV (min. 1), jet de sauvegarde contre la mort au début de chaque tour. Stabilisation DD 15.',
      ]],
      ['Sauvegarde contre la mort', [
        '1d10 qui doit être inférieur ou égal au CORPS, moins la pénalité de sauvegarde. Un 10 est toujours un échec. Chaque jet réussi augmente la pénalité de 1. Un seul échec et le personnage meurt.',
        'La pénalité revient à sa valeur de base quand le personnage est ramené à 1 PV.',
      ]],
      ['Blessures critiques', [
        'Elles surviennent quand au moins deux dés de dégâts font 6 (mêlée ou distance). On lance 2d6 sur la table Corps (ou Tête si tir visé). La blessure inflige 5 dégâts bonus directement aux PV, même si l’armure a tout arrêté, sans ablation.',
        'Exemples : bras cassé (inutilisable), jambe cassée (−4 MOUV), commotion, côtes cassées (dégâts bonus à chaque déplacement de plus de 4 m), membre arraché (pénalité de sauvegarde +1).',
      ]],
    ],
  },
  {
    id: 'soins',
    title: 'Soins',
    entries: [
      ['Stabiliser', [
        'Une action : TECH + Premiers soins (ou Secourisme avancé) + 1d10 contre le DD de l’état de blessure.',
      ]],
      ['Guérison naturelle', [
        'Une fois stabilisé, le personnage récupère des PV égaux à son CORPS par jour complet de repos. S’il force, il ne récupère rien, ses plaies se rouvrent et il faut le stabiliser de nouveau.',
        'Un personnage mortellement blessé et stabilisé remonte à 1 PV, puis reste inconscient environ une minute.',
      ]],
      ['Blessures critiques', [
        'Soin rapide (Premiers soins ou Secourisme avancé) pour retirer l’effet temporairement, puis traitement (Secourisme avancé ou chirurgie) pour la guérir.',
      ]],
    ],
  },
  {
    id: 'netrunning',
    title: 'Netrunning',
    entries: [
      ['Actions NET par tour (selon le rang d’Interface)', [
        '• Rang 1–3 : 2 actions · 4–6 : 3 · 7–9 : 4 · 10 : 5',
        'Se brancher (Jack In) se fait à 6 m d’un point d’accès, un mur bloque. Se déplacer d’étage en étage et copier un fichier sont gratuits.',
      ]],
      ['Capacités d’Interface (Interface + 1d10)', [
        '• Scanner : repérer les points d’accès (action physique).',
        '• Pathfinder : révéler les étages jusqu’au premier mot de passe plus difficile.',
        '• Backdoor : franchir un mot de passe (DD de l’étage).',
        '• Eye-Dee : identifier un fichier ou un objet de données.',
        '• Control : prendre le contrôle d’un nœud (caméras, tourelles, portes…).',
        '• Cloak : masquer sa présence (DD pour le netrunner adverse).',
        '• Slide : fuir une Black ICE (contre sa Perception + 1d10), une fois par tour.',
        '• Zap : 1d6 dégâts à un programme ou au cerveau d’un netrunner.',
        '• Virus : modifier l’architecture, uniquement depuis l’étage le plus bas.',
      ]],
      ['Sortir', [
        'Se débrancher proprement coûte une action NET. Être coupé (sortie de portée, déconnexion) déclenche l’effet de toutes les Black ICE actives contre vous.',
      ]],
    ],
  },
  {
    id: 'humanite',
    title: 'Humanité et cyberware',
    entries: [
      ['Humanité', [
        'Humanité = EMP × 10. Chaque implant coûte de l’Humanité (perte indiquée ou jet de dés). Quand la dizaine baisse, l’EMP baisse aussi (50 → 46 donne EMP 4).',
      ]],
      ['Cyberpsychose', [
        'À 0 d’Humanité ou moins, le personnage devient un cyberpsycho et passe sous le contrôle du MJ.',
      ]],
      ['Thérapie', [
        'Une semaine de traitement par un Medtech (qui ne peut pas se soigner lui-même) contre un DD. En cas de succès, une partie de l’Humanité perdue est restaurée. Le matériel est vendu par Biotechnica.',
      ]],
    ],
  },
  {
    id: 'progression',
    title: 'Réputation et progression',
    entries: [
      ['Points d’amélioration (PA)', [
        'Le MJ en distribue en fin de séance. Monter une compétence coûte 20 × le nouveau niveau (40 × pour les compétences ×2). Monter un rang de capacité de rôle coûte 60 × le nouveau rang.',
        'Un niveau à la fois, sans en sauter. À dépenser dans Fiche > Évolution.',
      ]],
      ['Réputation', [
        'De 0 à 10, attribuée par le MJ pour les actions marquantes. Elle indique qui vous reconnaît dans la rue.',
        'Face-à-face : SF + Réputation + 1d10 en opposition. Le perdant doit reculer ou subir −2 à toutes ses actions contre le vainqueur.',
      ]],
    ],
  },
];

// Parcours de vie (Lifepath) du livre de base Cyberpunk RED, p. 43-70, traduit en français.
// Chaque table : { id, label, die (6 ou 10), options[] } ; `choice: true` = choix libre (pas de dé).
// `when` : affiche la table seulement si une autre réponse vaut une certaine valeur.

export const CULTURES = [
  ['Nord-américain', ['Chinois', 'Cri', 'Créole', 'Anglais', 'Français', 'Navajo', 'Espagnol']],
  ['Sud / centre-américain', ['Créole', 'Anglais', 'Allemand', 'Guarani', 'Maya', 'Portugais', 'Quechua', 'Espagnol']],
  ['Europe de l’Ouest', ['Néerlandais', 'Anglais', 'Français', 'Allemand', 'Italien', 'Norvégien', 'Portugais', 'Espagnol']],
  ['Europe de l’Est', ['Anglais', 'Finnois', 'Polonais', 'Roumain', 'Russe', 'Ukrainien']],
  ['Moyen-Orient / Afrique du Nord', ['Arabe', 'Berbère', 'Anglais', 'Farsi', 'Français', 'Hébreu', 'Turc']],
  ['Afrique subsaharienne', ['Arabe', 'Anglais', 'Français', 'Haoussa', 'Lingala', 'Oromo', 'Portugais', 'Swahili', 'Twi', 'Yoruba']],
  ['Asie du Sud', ['Bengali', 'Dari', 'Anglais', 'Hindi', 'Népalais', 'Cingalais', 'Tamoul', 'Ourdou']],
  ['Asie du Sud-Est', ['Arabe', 'Birman', 'Anglais', 'Filipino', 'Hindi', 'Indonésien', 'Khmer', 'Malais', 'Vietnamien']],
  ['Asie de l’Est', ['Cantonais', 'Anglais', 'Japonais', 'Coréen', 'Mandarin', 'Mongol']],
  ['Océanie / îles du Pacifique', ['Anglais', 'Français', 'Hawaïen', 'Maori', 'Pama-nyungan', 'Tahitien']],
];

export const GENERAL_LIFEPATH = [
  {
    section: 'Personnalité et style',
    tables: [
      { id: 'personality', label: 'Personnalité', die: 10, options: [
        'Timide et secret', 'Rebelle, antisocial et violent', 'Arrogant, fier et distant', 'Lunatique, impulsif et têtu',
        'Pointilleux, maniaque et nerveux', 'Stable et sérieux', 'Fantasque et tête en l’air', 'Sournois et trompeur',
        'Intellectuel et détaché', 'Amical et ouvert'] },
      { id: 'clothing', label: 'Style vestimentaire', die: 10, options: [
        'Generic Chic (standard, coloré, modulable)', 'Leisurewear (confort, agilité, sport)', 'Urban Flash (tape-à-l’œil, techno, streetwear)',
        'Businesswear (autorité, prestance)', 'High Fashion (exclusif, couture)', 'Bohème (folk, rétro, libre)',
        'Bag Lady Chic (sans-abri, loqueteux)', 'Couleurs de gang (dangereux, rebelle)', 'Cuirs nomades (western, tribal)',
        'Asia Pop (vif, costumé, jeune)'] },
      { id: 'hair', label: 'Coiffure', die: 10, options: [
        'Crête iroquoise', 'Longs et en bataille', 'Courts et hérissés', 'Sauvages, dans tous les sens', 'Crâne rasé',
        'Rayés', 'Couleurs vives', 'Courts et soignés', 'Courts et bouclés', 'Longs et lisses'] },
      { id: 'affectation', label: 'Le détail dont vous ne vous séparez jamais', die: 10, options: [
        'Tatouages', 'Lunettes miroir', 'Scarifications rituelles', 'Gants cloutés', 'Anneaux dans le nez',
        'Piercings (langue ou autre)', 'Implants d’ongles étranges', 'Bottes ou talons cloutés', 'Mitaines', 'Lentilles étranges'] },
    ],
  },
  {
    section: 'Motivations',
    tables: [
      { id: 'value', label: 'Ce qui compte le plus pour vous', die: 10, options: [
        'L’argent', 'L’honneur', 'Votre parole', 'L’honnêteté', 'Le savoir', 'La vengeance', 'L’amour', 'Le pouvoir', 'La famille', 'L’amitié'] },
      { id: 'people', label: 'Ce que vous pensez des gens', die: 10, options: [
        'Je reste neutre.', 'Je reste neutre.', 'J’aime presque tout le monde.', 'Je déteste presque tout le monde.',
        'Les gens sont des outils : on s’en sert puis on les jette.', 'Chaque personne a de la valeur.',
        'Les gens sont des obstacles à détruire s’ils me barrent la route.', 'On ne peut se fier à personne.',
        'Qu’on les raye tous et que les cafards prennent la relève.', 'Les gens sont formidables !'] },
      { id: 'person', label: 'La personne qui compte le plus', die: 10, options: [
        'Un parent', 'Un frère ou une sœur', 'Un amour', 'Un ami', 'Vous-même', 'Un animal', 'Un professeur ou mentor',
        'Une personnalité publique', 'Un héros personnel', 'Personne'] },
      { id: 'possession', label: 'Votre bien le plus précieux', die: 10, options: [
        'Une arme', 'Un outil', 'Un vêtement', 'Une photo', 'Un livre ou un journal intime', 'Un enregistrement',
        'Un instrument de musique', 'Un bijou', 'Un jouet', 'Une lettre'] },
    ],
  },
  {
    section: 'Origines',
    tables: [
      { id: 'family', label: 'Milieu familial d’origine', die: 10, options: [
        'Cadres de corpo : riches, puissants, domestiques et sécurité privée.',
        'Managers de corpo : aisés, beaux quartiers, école privée ou de corpo.',
        'Techniciens de corpo : classe moyenne, conapt confortable, écoles techniques.',
        'Meute nomade : caravanes et kombis, on apprend tôt à conduire et se battre.',
        '« Famille » de gang : un foyer violent, la faim et la peur ; le gang vous a tout appris.',
        'Habitants de la Combat Zone : un immeuble délabré mais fortifié, de quoi manger la plupart du temps.',
        'Sans-abri urbains : voitures, bennes, conteneurs… l’école de la rue.',
        'Rats des mégastructures : un minuscule conapt dans une mégastructure d’après-guerre.',
        'Reclaimers : des pionniers qui rebâtissent une ville fantôme.',
        'Edgerunners : le foyer changeait au gré du « boulot » de vos parents.'] },
      { id: 'environment', label: 'Où vous avez grandi', die: 10, options: [
        'Dans la rue, sans adulte.', 'Dans une zone corpo sûre, coupée du reste de la ville.', 'Dans une meute nomade, de ville en ville.',
        'Dans une meute nomade liée au transport (bateaux, avions, caravanes).', 'Dans un quartier autrefois chic, en déclin, qui résiste aux boosters.',
        'Au cœur de la Combat Zone, dans un squat.', 'Dans une mégastructure contrôlée par une corpo ou la ville.',
        'Dans les ruines d’une ville reprise par des Reclaimers.', 'Dans une Drift Nation, ville flottante au large.',
        'Dans un « gratte-étoiles » corpo de luxe, au-dessus de la plèbe.'] },
      { id: 'crisis', label: 'La crise familiale', die: 10, options: [
        'Votre famille a tout perdu à cause d’une trahison.', 'Votre famille a tout perdu à cause d’une mauvaise gestion.',
        'Votre famille a été exilée ou chassée de chez elle.', 'Votre famille est emprisonnée ; vous seul vous êtes échappé.',
        'Votre famille a disparu ; vous êtes le dernier membre.', 'Votre famille a été tuée ; vous êtes le seul survivant.',
        'Votre famille est mêlée à une conspiration de longue date (crime, révolution…).', 'Votre famille a été dispersée par le malheur.',
        'Votre famille traîne une vendetta héréditaire.', 'Vous héritez d’une dette familiale à honorer.'] },
    ],
  },
  {
    section: 'Liens',
    tables: [
      { id: 'friends', label: 'Amis', die: 10, count: true, each: [
        { id: 'who', label: 'Qui est-ce ?', die: 10, options: [
          'Comme un grand frère / une grande sœur.', 'Comme un petit frère / une petite sœur.', 'Un professeur ou mentor.', 'Un partenaire ou collègue.',
          'Un ancien amour.', 'Un vieil ennemi.', 'Comme un parent.', 'Un ami d’enfance.', 'Quelqu’un de la rue.', 'Quelqu’un qui partage un but commun.'] },
      ] },
      { id: 'enemies', label: 'Ennemis', die: 10, count: true, each: [
        { id: 'who', label: 'Qui est-ce ?', die: 10, options: [
          'Un ancien ami', 'Un ancien amour', 'Un parent éloigné', 'Un ennemi d’enfance', 'Quelqu’un qui travaille pour vous',
          'Quelqu’un pour qui vous travaillez', 'Un partenaire ou collègue', 'Un cadre de corpo', 'Un fonctionnaire', 'Un boostergang'] },
        { id: 'cause', label: 'La cause', die: 10, options: [
          'L’un a fait perdre la face à l’autre.', 'L’un a causé la perte d’un amour, d’un ami ou d’un proche.', 'Une humiliation publique.',
          'L’un a accusé l’autre de lâcheté ou d’un grave défaut.', 'L’un a abandonné ou trahi l’autre.', 'L’un a refusé une offre d’emploi ou une avance.',
          'Vous ne vous supportez pas, c’est tout.', 'Rivaux amoureux.', 'Rivaux en affaires.', 'L’un a fait accuser l’autre d’un crime.'] },
        { id: 'means', label: 'Ce qu’il peut vous opposer', die: 10, options: [
          'Lui-même, et il ne fera pas d’effort.', 'Lui-même.', 'Lui-même et un ami proche.', 'Lui-même et quelques amis (1d10/2).',
          'Lui-même et quelques amis (1d10/2).', 'Tout un gang (1d10+5 personnes).', 'La police locale.',
          'Un caïd puissant ou une petite corpo.', 'Une corpo puissante.', 'Une ville, un gouvernement ou une agence.'] },
        { id: 'revenge', label: 'Si vous vous recroisez', die: 10, options: [
          'L’éviter.', 'L’éviter.', 'Rage meurtrière.', 'Rage meurtrière.', 'Le poignarder dans le dos, indirectement.',
          'Le poignarder dans le dos, indirectement.', 'L’attaquer verbalement.', 'L’attaquer verbalement.',
          'Le faire accuser d’un crime.', 'Le tuer ou le mutiler.'] },
      ] },
      { id: 'loves', label: 'Amours tragiques', die: 10, count: true, each: [
        { id: 'end', label: 'Comment ça a fini', die: 10, options: [
          'Mort dans un accident.', 'Disparu mystérieusement.', 'Ça n’a simplement pas marché.', 'Un but ou une vendetta vous a séparés.',
          'Enlevé.', 'Devenu fou ou cyberpsychotique.', 'Suicide.', 'Tué dans un combat.', 'Un rival vous a évincé.', 'Emprisonné ou exilé.'] },
      ] },
    ],
  },
  {
    section: 'But',
    tables: [
      { id: 'goal', label: 'Votre but dans la vie', die: 10, options: [
        'Se débarrasser d’une mauvaise réputation.', 'Gagner pouvoir et contrôle.', 'Quitter la rue, coûte que coûte.',
        'Faire souffrir quiconque vous contrarie.', 'Oublier votre vie passée.', 'Traquer les responsables de votre misère et les faire payer.',
        'Récupérer ce qui vous revient.', 'Sauver, si possible, un proche de votre passé.', 'La gloire et la reconnaissance.', 'Être craint et respecté.'] },
    ],
  },
];

const partner6 = ['Un membre de la famille', 'Un vieil ami', 'Peut-être aussi une romance', 'Un mentor', 'Un partenaire secret lié à la pègre ou un gang', 'Un partenaire secret lié à une corpo'];
const ethics6 = (subject) => [
  `${subject} œuvre toujours pour le bien.`,
  `${subject} est juste et honnête.`,
  `${subject} dérape parfois, mais c’est rare.`,
  `${subject} contourne les règles pour obtenir ce qu’il faut.`,
  `${subject} est impitoyable et ne pense qu’au profit.`,
  `${subject} est totalement corrompu(e).`,
];

export const ROLE_LIFEPATH = {
  Rockerboy: [
    { id: 'kind', label: 'Quel genre de Rockerboy', die: 10, options: ['Musicien', 'Slameur', 'Artiste de rue', 'Performeur', 'Humoriste', 'Orateur', 'Politique', 'Rappeur', 'DJ', 'Idoru'] },
    { id: 'group', label: 'En groupe ou en solo ?', choice: true, options: ['En groupe', 'En solo'] },
    { id: 'wasGroup', label: 'Avez-vous déjà été dans un groupe ?', choice: true, options: ['Oui', 'Non'], when: ['group', 'En solo'] },
    { id: 'left', label: 'Pourquoi êtes-vous parti ?', die: 6, when: ['wasGroup', 'Oui'], options: [
      'Vous étiez odieux, le groupe vous a viré.', 'Surpris avec le ou la partenaire d’un membre.', 'Le reste du groupe est mort dans un « accident ».',
      'Le groupe a été assassiné ou brisé par des ennemis.', 'Séparation pour « différends artistiques ».', 'Vous avez choisi la carrière solo.'] },
    { id: 'venue', label: 'Où vous produisez-vous ?', die: 6, options: ['Cafés alternatifs', 'Clubs privés', 'Bars miteux', 'Performances sauvages', 'Boîtes de nuit de la ville', 'Sur le Data Pool'] },
    { id: 'gunning', label: 'Qui vous en veut ?', die: 6, options: [
      'Un ancien membre qui pense que vous l’avez trahi.', 'Un groupe rival qui veut votre public.', 'Des corpos qui n’aiment pas votre message.',
      'Un critique ou « influenceur » qui veut vous couler.', 'Une ancienne star qui se sent menacée.', 'Un ex ou une figure médiatique qui veut se venger.'] },
  ],
  Solo: [
    { id: 'kind', label: 'Quel genre de Solo', die: 6, options: ['Exécuteur de corpo qui fait des extras', 'Agent d’opérations noires (corpo ou freelance)', 'Garde du corps', 'Gros bras à louer', 'Justicier de quartier à louer', 'Tueur à gages'] },
    { id: 'moral', label: 'Votre boussole morale', die: 6, options: [
      'Toujours du côté du bien, contre les « méchants ».', 'Toujours épargner les innocents.', 'Quelques écarts, mais rares.',
      'Impitoyable : n’importe quel contrat pour l’argent.', 'Prêt à contourner la loi pour finir le travail.', 'Totalement mauvais, et vous aimez ça.'] },
    { id: 'gunning', label: 'Qui vous en veut ?', die: 6, options: [
      'Une corpo que vous avez fâchée.', 'Un boostergang que vous avez affronté.', 'Des flics corrompus, ou qui vous croient coupable.',
      'Un Solo rival d’une autre corpo.', 'Un Fixer qui vous voit comme une menace.', 'Un Solo rival qui a fait de vous sa némésis.'] },
    { id: 'territory', label: 'Votre territoire', die: 6, options: ['Une zone corpo', 'Les Combat Zones', 'Toute la ville', 'Le territoire d’une seule corpo', 'Le territoire d’un Fixer ou contact', 'Là où est l’argent'] },
  ],
  Netrunner: [
    { id: 'kind', label: 'Quel genre de Netrunner', die: 6, options: ['Freelance, pirate à louer', 'Runner corpo qui pirate pour le système', 'Hacktiviste qui expose les méchants', 'Vous craquez des systèmes pour le plaisir', 'Membre d’une équipe de freelances', 'Pirate pour un Media, un politique ou un Lawman'] },
    { id: 'partner', label: 'Partenaire ou seul ?', choice: true, options: ['Un partenaire', 'Seul'] },
    { id: 'partnerWho', label: 'Qui est votre partenaire ?', die: 6, when: ['partner', 'Un partenaire'], options: ['Un membre de la famille', 'Un vieil ami', 'Peut-être aussi une romance', 'Un partenaire secret qui pourrait être une IA renégate', 'Un partenaire secret lié à la pègre ou un gang', 'Un partenaire secret lié à une corpo'] },
    { id: 'workspace', label: 'Votre espace de travail', die: 6, options: ['Des écrans partout.', 'C’est plus joli en Virtualité, promis.', 'Un lit crasseux couvert de câbles.', 'Corpo, modulaire et utilitaire.', 'Minimaliste, propre et rangé.', 'Il a envahi tout votre logement.'] },
    { id: 'clients', label: 'Vos autres clients', die: 6, options: ['Des Fixers du coin.', 'Des gangers qui protègent votre coin.', 'Des cadres de corpo pour des projets « noirs ».', 'Des Solos qui font sécuriser leurs systèmes.', 'Des Nomades et Fixers pour leurs systèmes familiaux.', 'Vous-même : vous vendez ce que vous trouvez sur le NET.'] },
    { id: 'programs', label: 'D’où viennent vos programmes', die: 6, options: ['Fouilles dans les zones abandonnées.', 'Volés aux Netrunners que vous grillez.', 'Un Fixer contre du piratage.', 'Des cadres de corpo contre vos services.', 'Des accès dérobés à des entrepôts corpo.', 'Les Night Markets.'] },
    { id: 'gunning', label: 'Qui vous en veut ?', die: 6, options: ['Une IA renégate ou un fantôme du NET.', 'Des Netrunners rivaux.', 'Des corpos qui vous veulent en exclusivité.', 'Des Lawmen qui vous voient en « black hat ».', 'D’anciens clients qui se sentent arnaqués.', 'Un Fixer ou client qui vous veut en exclusivité.'] },
  ],
  Tech: [
    { id: 'kind', label: 'Quel genre de Tech', die: 10, options: ['Technicien cyberware', 'Mécanicien auto', 'Touche-à-tout', 'Technicien en petite électronique', 'Armurier', 'Inventeur fou', 'Mécanicien robots et drones', 'Mécanicien machines lourdes', 'Récupérateur', 'Mécanicien naval'] },
    { id: 'workspace', label: 'Votre atelier', die: 6, options: ['Un fouillis de plans papier.', 'Tout est codé par couleur, et c’est quand même l’enfer.', 'Entièrement numérique, sauvegardé chaque jour.', 'Vous concevez tout sur votre Agent.', 'Vous gardez tout, au cas où.', 'Vous seul comprenez votre classement.'] },
    { id: 'partner', label: 'Partenaire ou seul ?', choice: true, options: ['Un partenaire', 'Seul'] },
    { id: 'partnerWho', label: 'Qui est votre partenaire ?', die: 6, when: ['partner', 'Un partenaire'], options: partner6 },
    { id: 'clients', label: 'Vos principaux clients', die: 6, options: ['Des Fixers du coin.', 'Des gangers qui protègent votre atelier.', 'Des cadres de corpo pour des projets « noirs ».', 'Des Solos pour l’entretien de leurs armes.', 'Des Nomades et Fixers qui apportent de la tech « trouvée ».', 'Vous-même : vous vendez vos créations.'] },
    { id: 'supplies', label: 'D’où viennent vos pièces', die: 6, options: ['Épaves des zones abandonnées.', 'Sur les corps après les fusillades.', 'Un Fixer contre des réparations.', 'Des cadres de corpo contre vos services.', 'Des accès dérobés à des entrepôts corpo.', 'Les Night Markets.'] },
    { id: 'gunning', label: 'Qui vous en veut ?', die: 6, options: ['Des gangers qui vous veulent en exclusivité.', 'Un Tech rival qui vole vos clients.', 'Des corpos qui vous veulent en exclusivité.', 'Un fabricant que vos mods menacent.', 'Un ancien client qui se sent arnaqué.', 'Un Tech rival qui convoite vos pièces.'] },
  ],
  Medtech: [
    { id: 'kind', label: 'Quel genre de Medtech', die: 10, options: ['Chirurgien', 'Généraliste', 'Urgentiste', 'Psychiatre', 'Thérapeute de cyberpsychose', 'Ripperdoc', 'Opérateur de cryosystèmes', 'Pharmacien', 'Bodysculpteur', 'Médecin légiste'] },
    { id: 'partner', label: 'Partenaire ou seul ?', choice: true, options: ['Un partenaire', 'Seul'] },
    { id: 'partnerWho', label: 'Vos partenaires', die: 6, when: ['partner', 'Un partenaire'], options: ['Une équipe Trauma Team', 'Un vieil ami', 'Peut-être aussi une romance', 'Un membre de la famille', 'Un partenaire secret lié à la pègre ou un gang', 'Un partenaire secret lié à une corpo'] },
    { id: 'workspace', label: 'Votre cabinet', die: 6, options: ['Stérilisé chaque matin, réglé comme une horloge.', 'Plus à la pointe, mais confortable.', 'Le cryo sert aussi à rafraîchir les boissons.', 'Tout est à usage unique et rangé compacté.', 'Moins propre que vos patients l’espéraient.', 'Méticuleusement rangé, affûté et stérilisé.'] },
    { id: 'clients', label: 'Vos principaux clients', die: 6, options: ['Des Fixers du coin.', 'Des gangers qui vous protègent contre des soins.', 'Des cadres de corpo pour des projets médicaux « noirs ».', 'Des Solos et combattants.', 'Des Nomades et Fixers qui amènent leurs blessés.', 'Du travail paramédical pour Trauma Team.'] },
    { id: 'supplies', label: 'D’où viennent vos fournitures', die: 6, options: ['Stocks médicaux des zones abandonnées.', 'Sur les corps après les fusillades.', 'Un Fixer contre des soins.', 'Des corpos ou Trauma Team contre vos services.', 'Des accès dérobés à des entrepôts corpo ou d’hôpital.', 'Les Night Markets.'] },
  ],
  Media: [
    { id: 'kind', label: 'Quel genre de Media', die: 6, options: ['Blogueur', 'Écrivain (livres)', 'Vidéaste', 'Documentariste', 'Journaliste d’investigation', 'Scribe de rue'] },
    { id: 'outlet', label: 'Comment votre travail touche le public', die: 6, options: ['Magazine mensuel', 'Blog', 'Flux vidéo grand public', 'Chaîne d’info', 'Ventes de « livres »', 'Screamsheets'] },
    { id: 'ethics', label: 'Votre éthique', die: 6, options: [
      'Journalisme honnête : seulement la vérité vérifiable.', 'Honnête, mais prêt à suivre rumeurs et ouï-dire.', 'Quelques écarts, mais vous avez des principes.',
      'Toutes les règles peuvent plier, mais seulement contre les méchants.', 'Impitoyable et prêt à enfreindre la loi pour percer.', 'Totalement corrompu : votre plume est à vendre.'] },
    { id: 'stories', label: 'Les histoires que vous voulez raconter', die: 6, options: ['Intrigues politiques', 'Impact écologique', 'Actualité people', 'Chute des corpos', 'Éditoriaux', 'Propagande'] },
  ],
  Exec: [
    { id: 'corp', label: 'Pour quel genre de corpo', die: 10, options: ['Finance', 'Médias et communication', 'Cybertech et technologies médicales', 'Pharmacie et biotech', 'Alimentation, vêtements, biens de consommation', 'Énergie', 'Électronique personnelle et robotique', 'Services aux entreprises', 'Services aux particuliers', 'Immobilier et construction'] },
    { id: 'division', label: 'Votre division', die: 6, options: ['Achats', 'Production', 'Recherche et développement', 'Ressources humaines', 'Relations publiques / publicité', 'Fusions et acquisitions'] },
    { id: 'ethics', label: 'Votre corpo est-elle bonne ou mauvaise ?', die: 6, options: ethics6('La corpo') },
    { id: 'base', label: 'Où est basée votre corpo', die: 6, options: ['Une ville', 'Plusieurs villes', 'Tout l’État', 'National', 'International, quelques grandes villes', 'International, partout'] },
    { id: 'gunning', label: 'Qui en veut à votre groupe ?', die: 6, options: ['Une corpo rivale du même secteur.', 'La police vous surveille.', 'Les médias locaux veulent votre peau.', 'Des divisions de votre propre corpo se font la guerre.', 'Le gouvernement local n’aime pas votre corpo.', 'Des multinationales préparent une OPA hostile.'] },
    { id: 'boss', label: 'Vos rapports avec votre patron', die: 6, options: ['Il vous guide, mais méfiez-vous de ses ennemis.', 'Il vous laisse carte blanche et ne veut rien savoir.', 'Un microgestionnaire qui se mêle de tout.', 'Un psychopathe imprévisible et paranoïaque.', 'Il est cool et vous couvre face aux rivaux.', 'Votre ascension le menace : il prépare un coup de couteau.'] },
  ],
  Lawman: [
    { id: 'position', label: 'Votre poste', die: 6, options: ['Garde', 'Patrouille de quartier', 'Police judiciaire', 'Intervention (SWAT)', 'Patrouille motorisée', 'Affaires internes'] },
    { id: 'jurisdiction', label: 'Votre juridiction', die: 6, options: ['Zones corpo', 'Zone de patrouille standard', 'Combat Zones', 'Périphérie', 'Zones de reconstruction', 'Autoroutes'] },
    { id: 'corruption', label: 'Votre unité est-elle corrompue ?', die: 6, options: [
      'Police honnête, éthique stricte.', 'Honnête, mais dure avec les délinquants.', 'Quelques écarts, mais rares.',
      'Prête à tout pour coincer les méchants.', 'Impitoyable, prête à enfreindre la loi pour tenir la rue.', 'Totalement corrompue.'] },
    { id: 'gunning', label: 'Qui en veut à votre unité ?', die: 6, options: ['Le crime organisé', 'Des boostergangs', 'Un collectif de contrôle de la police', 'Des politiciens véreux', 'Des contrebandiers', 'Des criminels de rue'] },
    { id: 'target', label: 'La cible principale de votre unité', die: 6, options: ['Le crime organisé', 'Des boostergangs', 'Des trafiquants de drogue', 'Des politiciens véreux', 'Des contrebandiers', 'La délinquance de rue'] },
  ],
  Fixer: [
    { id: 'kind', label: 'Quel genre de Fixer', die: 10, options: [
      'Négociateur entre gangs rivaux.', 'Fournisseur de raretés pour clientèle exclusive.', 'Agent de Solos ou de Techs.', 'Fournisseur régulier des Night Markets (nourriture, médicaments, drogues).',
      'Fournisseur de marchandises très illégales.', 'Fournisseur de pièces et de matériel médical.', 'Gérant de plusieurs Night Markets.',
      'Courtier en machines lourdes, véhicules militaires et avions.', 'Receleur pour les pilleurs de corpos ou de Combat Zones.', 'Agent exclusif d’un Media, d’un Rockerboy ou d’une meute nomade.'] },
    { id: 'partner', label: 'Partenaire ou seul ?', choice: true, options: ['Un partenaire', 'Seul'] },
    { id: 'partnerWho', label: 'Qui est votre partenaire ?', die: 6, when: ['partner', 'Un partenaire'], options: partner6 },
    { id: 'office', label: 'Votre « bureau »', die: 6, options: ['Aucun : vous restez mobile.', 'Une banquette dans un bar du coin.', 'Messages sur le Data Pool et boîtes aux lettres mortes.', 'Une pièce dans un entrepôt, une boutique ou une clinique.', 'Un immeuble abandonné.', 'Le hall d’un hôtel-capsule.'] },
    { id: 'clients', label: 'Vos clients annexes', die: 6, options: ['Des Rockerboys ou Medias qui veulent des contrats.', 'Des gangers qui protègent votre coin.', 'Des cadres de corpo pour des achats « noirs ».', 'Des Solos qui cherchent du travail.', 'Des Nomades et Fixers pour monter des affaires.', 'Des politiques ou cadres qui ont besoin d’infos.'] },
    { id: 'gunning', label: 'Qui vous en veut ?', die: 6, options: ['Des gangers qui vous veulent en exclusivité.', 'Des Fixers rivaux qui volent vos clients.', 'Des cadres qui vous veulent en exclusivité.', 'L’ennemi d’un ancien client qui « fait le ménage ».', 'Un ancien client qui se sent arnaqué.', 'Un Fixer rival qui convoite vos ressources.'] },
  ],
  Nomad: [
    { id: 'size', label: 'Taille de votre meute', die: 6, options: ['Une tribu ou famille élargie', 'Une vingtaine de membres', 'Quarante ou cinquante membres', 'Une centaine ou plus', 'Une Blood Family (des centaines)', 'Une famille affiliée (plusieurs Blood Families)'] },
    { id: 'base', label: 'Votre meute est basée…', choice: true, options: ['Sur terre', 'Dans les airs', 'En mer'] },
    { id: 'land', label: 'Sur terre, que fait-elle ?', die: 10, when: ['base', 'Sur terre'], options: ['Gang de motards', 'Transport de passagers', 'Chautauqua / école', 'Spectacle itinérant / fête foraine', 'Ouvriers agricoles itinérants', 'Transport de fret', 'Protection de convois', 'Contrebande', 'Armée de mercenaires', 'Équipe de construction'] },
    { id: 'air', label: 'Dans les airs, que fait-elle ?', die: 6, when: ['base', 'Dans les airs'], options: ['Piraterie aérienne', 'Transport de fret', 'Transport de passagers', 'Protection d’appareils', 'Contrebande', 'Soutien au combat'] },
    { id: 'sea', label: 'En mer, que fait-elle ?', die: 6, when: ['base', 'En mer'], options: ['Piraterie', 'Transport de fret', 'Transport de passagers', 'Contrebande', 'Soutien au combat', 'Guerre sous-marine'] },
    { id: 'job', label: 'Votre rôle dans la meute', die: 6, options: ['Éclaireur (négociateur)', 'Outrider (protection, armes)', 'Pilote / conducteur de transport', 'Chef de chargement (gros convois)', 'Contrebandier solo', 'Approvisionnement (carburant, véhicules…)'] },
    { id: 'philosophy', label: 'La philosophie de la meute', die: 6, options: [
      'Toujours du côté du bien, ouverte aux autres.', 'Une affaire de famille, juste et honnête.', 'Quelques écarts, mais rares.',
      'Elle contourne les règles pour ce dont elle a besoin.', 'Impitoyable et égoïste.', 'Totalement mauvaise : elle terrorise les routes.'] },
    { id: 'gunning', label: 'Qui en veut à votre meute ?', die: 6, options: ['Le crime organisé', 'Des boostergangs', 'Des trafiquants de drogue', 'Des politiciens véreux', 'Des meutes rivales du même secteur', 'Des flics ripoux'] },
  ],
};

/** Nombre d'amis, d'ennemis ou d'amours : 1d10 − 7, minimum 0. */
export const countFromRoll = roll => Math.max(0, roll - 7);

/** Table visible selon les réponses déjà données (`when`). */
export const tableVisible = (table, answers) => !table.when || answers[table.when[0]] === table.when[1];

# AGENT — Night City

Prototype d’Agent personnel pour une campagne de JDR Cyberpunk avec règles maison. Interface française responsive : tableau de bord, communications locales, contrats, fiche avec six caractéristiques renommables, points de vie, eurodollars et notes/inventaire.

## Développement

Node.js 22.12+ (validé avec Node 24).

```sh
npm ci --cache /workspace/.npm-cache
npm run dev
```

Production : `npm run build`, puis héberger le contenu de `dist` sur GitHub Pages ou un autre hébergement statique HTTPS. `npm run preview` vérifie le build localement. Aucun serveur applicatif n’est requis sur l’hébergement.

## Portée actuelle

Personnages et données de démonstration enregistrés dans le localStorage du navigateur. Aucun compte ni synchronisation des dossiers ou véritable envoi de messages. Le plateau MJ affiche des lieux publiés avec le site ; les joueurs récupèrent les nouveautés au rechargement (voir la section Plateau MJ). Ne pas y stocker de données sensibles. Effacer les données du site réinitialise la démo.

Le manifeste et le service worker préparent l’installation mobile sur navigateur compatible, via HTTPS. Le cache permet de réouvrir les ressources déjà consultées hors ligne. Installation mobile et fonctionnement hors ligne sur appareil réel restent à vérifier. Les polices Google sont facultatives et disposent de polices de repli.

Pour le jeu partagé : prévoir authentification, campagnes et rôles MJ/joueur, base de données avec contrôle des accès et messagerie temps réel. Les règles maison détaillées restent à définir avant d’automatiser les calculs.

## Vérification effectuée

Compilation Vite et parcours automatisé Chromium : accueil, modification et persistance du nom après rechargement, ajout d’un message local, contrat terminé/réactivable, viewport mobile de 390 pixels sans débordement horizontal et absence d’erreur JavaScript.

## GitHub Pages

Le build cible `/CyberpunkApp/`. Le workflow **Publier le site sur GitHub Pages** compile puis déploie `dist` à chaque push sur `main`. Choisir **GitHub Actions** comme source dans les paramètres Pages. Voir la section Plateau MJ pour le parcours complet de publication. Aucun déploiement ne se déclenche automatiquement à l’enregistrement d’un lieu.

## Synchronisation entre appareils (Firebase)

Les fiches, connaissances du glossaire, PNJ et plateaux sont partagés en direct entre tous les appareils d’une même **campagne** grâce à Firestore (plan gratuit Spark de Firebase). L’application continue d’écrire dans le localStorage ; `sync.js` envoie les clés partagées vers `campaigns/{CODE}/kv/{clé}` et réécrit localement ce qui arrive des autres appareils. Les écrans déjà ouverts se mettent à jour comme pour un second onglet. La dernière écriture l’emporte, clé par clé. Les valeurs volumineuses (portraits) sont découpées en morceaux de 300 000 caractères.

Restent propres à chaque appareil : le profil choisi (`fia-session`), le code de campagne (`fia-campaign`), les dossiers importés à la main (`fia-glossary-received-*`) et le fond de carte importé (IndexedDB).

### Mise en place (une fois)

1. Créer un projet sur la console Firebase, activer **Authentication → Anonyme** et créer **Firestore Database** en mode production.
2. Coller le contenu de `firestore.rules` dans **Firestore → Règles** et publier.
3. Ajouter une application Web au projet et recopier son `firebaseConfig` dans `firebase-config.js`. Ces valeurs ne sont pas secrètes.
4. Publier le site. Tant que `apiKey` est vide, l’application fonctionne comme avant, sans synchronisation ni fenêtre de campagne.

### Utilisation

Au premier lancement, chaque appareil demande un **code de campagne** (4 à 24 caractères). Tous les appareils de la table saisissent le même code. Le badge en bas à droite indique l’état (Synchronisé, Hors ligne, Erreur) et permet de changer ou quitter la campagne. « Continuer sans synchro » garde le fonctionnement local.

À la connexion, les données déjà présentes dans la campagne remplacent celles de l’appareil ; ce qui n’existe que sur l’appareil est envoyé. Le MJ peut donc amorcer une nouvelle campagne depuis son navigateur actuel en rejoignant un code neuf en premier. Hors ligne, les modifications sont gardées et envoyées au retour du réseau.

### Sécurité

Le code de campagne fait office de mot de passe partagé : choisir un code peu devinable. Toutes les données d’une campagne (y compris les notes MJ des PNJ) sont lisibles par les appareils qui connaissent le code ; le filtrage MJ/joueur reste un filtrage d’affichage, suffisant pour une table privée de confiance.

### Vérification

`npm test` couvre les règles de clés, la normalisation du code et le découpage. Le parcours à deux appareils a été vérifié dans Chromium contre l’émulateur Firebase (Auth + Firestore) : amorçage par le MJ, réception à la connexion, fiche joueur reçue par le MJ, modification MJ visible en direct sur l’écran joueur, valeur de 950 Ko, remplacement et suppression, isolement entre campagnes, code mémorisé, mode local, affichage mobile, aucune erreur JavaScript. Pour rejouer contre l’émulateur : `VITE_FIREBASE_EMULATOR=127.0.0.1 npm run dev` avec une configuration de projet `demo-*`.

## Profils locaux

L’écran d’entrée propose MJ, J1 et J2, sans mot de passe. J1 et J2 disposent de données distinctes dans le localStorage (`fia-profile-j1` et `fia-profile-j2`). L’ancienne sauvegarde `agent-demo` est récupérée dans J1 à sa première ouverture, sans supprimer la source. La sélection est conservée dans le sessionStorage de l’onglet jusqu’à déconnexion. Le profil MJ affiche les résumés des deux fiches sur le même navigateur et permet leur actualisation.

Ces profils sont une sélection de terminal, pas une authentification ni un contrôle d’accès. Aucun partage entre appareils n’est encore fourni.

Validation profils : ouverture MJ/J1/J2, sauvegarde et rechargement de session, déconnexion, isolation des messages J1/J2, aperçu MJ, migration de l’ancienne sauvegarde et affichage mobile.

## Glossaire des corporations — éditeur MJ

Dix corporations : Arasaka, Militech, Kang Tao, Biotechnica, Petrochem, SovOil, Trauma Team, Night Corp, Zetatech et Kiroshi. Les textes initiaux sont dans `corporations.js`. Le stockage et la migration sont dans `glossary-model.js`, l’interface dans `glossary.js`.

Depuis MJ → Glossaire / Connaissances :

- Modifier le nom, le secteur, l’origine et la source HTTPS de la corporation.
- Ajouter des blocs avec titre et texte ; ils sont masqués par défaut.
- Éditer chaque bloc et cocher J1 et/ou J2, puis enregistrer.
- Supprimer un bloc après confirmation.
- Exporter le dossier de chaque joueur : seuls ses blocs visibles sont inclus.

Les trois niveaux ont été supprimés de l’interface. Lors de la première utilisation, les six rubriques initiales de chaque corporation deviennent six blocs indépendants. Les anciens réglages sont convertis en visibilité par bloc, sans supprimer la sauvegarde source. Les modifications sont conservées dans `fia-glossary-editor-v1`.

Les joueurs n’affichent et ne recherchent que leurs blocs visibles. Ils peuvent importer le dossier JSON du MJ ; le fichier est validé et enregistré dans `fia-glossary-received-j1` ou `fia-glossary-received-j2`. Un enregistrement MJ dans le même navigateur remplace ces copies reçues par les données locales à jour. Les nouveaux exports sont au format `fia-glossary-blocks`, version 1 ; les anciens fichiers de niveaux doivent être réexportés depuis le MJ.

### Limites et sources

Le fonctionnement reste local au navigateur. Pour un autre appareil, envoyer le fichier exporté au joueur et le réimporter après chaque changement. Il n’y a pas de synchronisation automatique ni d’authentification ; le filtrage d’affichage ne constitue pas un contrôle d’accès sécurisé.

Le wiki `cyberpunk.fandom.com` et son serveur d’images `static.wikia.nocookie.net` sont bloqués par le proxy (CONNECT 403). Les textes initiaux restent provisoires et les SVG de `public/corporations/` sont des signatures graphiques non officielles. Autoriser ces domaines est nécessaire pour vérifier les textes et récupérer les vrais logos. Les fiches comportent les liens des sources prévues ; le MJ peut les modifier. Les pages externes peuvent contenir des spoilers.

### Vérifications

Compilation et parcours Chromium : migration des anciens réglages, ajout/modification/suppression des blocs, visibilité indépendante J1/J2, sauvegarde après rechargement, recherche excluant les blocs masqués, export excluant leur contenu, import du dossier joueur, édition de la présentation et affichage mobile MJ/joueur sans débordement, aucune erreur JavaScript.

## Carte tactique de Night City

Onglet « Carte » pour J1/J2 et bouton « Carte / Night City » pour le MJ. Le plan SVG original présente les six districts urbains, les Badlands, un repère Dogtown (Phantom Liberty) et 17 lieux. Données dans `night-city-data.js`, interactions dans `night-city.js`.

Fonctions : déplacement par glisser, zoom borné de 100 à 500 %, recentrage, sélection des districts et lieux, fiches descriptives, recherche, filtres district/type. Contrôles clavier : Tab puis Entrée/Espace pour choisir les éléments ; sur le plan, flèches pour déplacer, +/− pour zoomer et 0 pour recentrer. Sur écran tactile : glisser et pincement. Sur ordinateur : boutons de zoom ou Ctrl/molette. Aucun service de tuiles externe ni dépendance cartographique.

### Précision et références

Ce plan est schématique et non à l’échelle. Routes, limites et positions sont dessinées approximativement pour le jeu de rôle. Il ne reproduit pas la carte du jeu et ne fournit pas d’itinéraire. Les descriptions restent provisoires.

Les tentatives de consultation de `https://night-city-geoguessr.site/` et `https://cyberpunk.fandom.com/wiki/Night_City` ont échoué (proxy CONNECT 403). Aucune image ni donnée n’a été extraite de ces sites. Les liens sont proposés comme références à consulter ; il faut autoriser `night-city-geoguessr.site` et `cyberpunk.fandom.com` dans les paramètres réseau pour vérifier la géographie et les informations. Les sites peuvent nécessiter d’autres domaines de ressources après ce premier accès.

Validation : compilation, accès joueurs/MJ, sept secteurs et 17 lieux, sélection et descriptions, zoom/recentrage/déplacement, clavier, recherche sans résultat, filtres croisés et affichage à 390/768/1024 pixels sans débordement. Aucune erreur JavaScript pendant le parcours. Le pincement est implémenté mais reste à vérifier sur téléphone réel.

## Carte de référence fournie — recalage et import local

Le plan utilise désormais le repère 956 × 980 de l’image fournie par l’utilisateur. Les contours sont retracés visuellement et les repères repositionnés approximativement. Les routes fictives du précédent schéma sont supprimées. Les emplacements précis des lieux restent à valider.

L’image de la conversation n’est pas accessible comme fichier dans l’exécuteur : aucun fond satellite fourni n’est donc présent dans le dépôt. MJ → Carte → « Importer la carte de référence » permet de sélectionner cette image complète en PNG/JPG/WebP, jusqu’à 20 Mo, sans recadrage. Le ratio doit correspondre à 956 × 980 (tolérance de 2 %).

Le Blob est conservé dans IndexedDB (`fia-map-assets`), commun aux profils du même navigateur et de la même origine. Il suit exactement les transformations des zones et repères. L’import est réservé à l’interface MJ ; un bouton permet de retirer le fond. Les joueurs voient le fond importé lorsqu’ils ouvrent leur carte. Sans fond, seuls les contours recalés sont affichés.

Le fichier n’est pas envoyé à GitHub et ne se synchronise pas entre appareils. Pour un fond par défaut partagé par tous, il faut récupérer le fichier original dans le dépôt puis le publier comme ressource statique. Cette partie reste en attente de l’accès au fichier.

Validation supplémentaire avec une image de test générée de 956 × 980 (pas l’image utilisateur) : import, validation du type, conservation du fond existant en cas d’image invalide, persistance IndexedDB après rechargement, affichage joueur, contrôles réservés au MJ, suppression du fond et rendu mobile. Les contrôles de carte précédents passent également.

## Carte — section Corporations

Une section dépliable permet de choisir l’une des dix corporations. La sélection isole ses repères et superpose des polygones d’influence ; trois cases commandent séparément QG local (losange), sites principaux (cercles) et influence (zones colorées en pointillé). Les repères ouvrent les fiches existantes et restent compatibles avec recherche, district, type, zoom et fond importé. Choisir une corporation efface les autres filtres pour éviter un résultat vide trompeur. « Effacer la sélection » revient aux lieux généraux.

Les données sont dans `corporation-map-data.js`. Le siège mondial est décrit séparément du QG local : on ne positionne pas Tokyo ou Washington à Night City. Plusieurs corporations n’ont pas de site local suffisamment renseigné ; un état explicite le signale. Les rattachements et positions existants restent provisoires, les références étant toujours inaccessibles. L’implantation industrielle Petrochem est explicitement une proposition de campagne non vérifiée.

Les zones d’influence sont des propositions pour la campagne, pas des frontières canoniques, des possessions ou un contrôle exclusif. Elles sont dessinées sur les sous-quartiers plutôt que sur tous les districts. Trauma Team n’est pas représentée comme possédant la ville sous prétexte de couverture médicale.

Validation : dix choix de corporation, sélection Arasaka (QG local et trois sites), activation indépendante des couches, fiches, filtres croisés, distinction des sièges hors carte, états sans site renseigné, chargement des visuels, retour aux lieux généraux, profils MJ/joueur et affichage mobile ; régression de l’import et de la conservation du fond de carte.

## Arborescence des corporations et lieux affiliés

La liste déroulante simple est remplacée par une arborescence native accessible : « Corporations » → ouvrir Arasaka (ou une autre corporation) → choisir un lieu affilié. L’ouverture d’une branche active sa couche et ferme visuellement l’ancienne. Un clic sur le lieu réactive sa couche si nécessaire, centre la carte et ouvre sa fiche. Les filtres précédents sont remis à zéro lors d’un changement de corporation ou d’une sélection dans l’arbre.

Arasaka présente six entrées : tour, Waterfront, parc industriel, Konpeki Plaza, domaine Arasaka et Ebunike (lien avec Adam Smasher, sans affirmation de propriété). Militech comprend également une entrée Cynosure liée à Phantom Liberty, explicitement signalée comme spoiler et approximative. Les corporations sans emplacement renseigné affichent un message dédié.

Les nouvelles tentatives d’accès au wiki et à Geoguessr ont encore été refusées par le proxy (CONNECT 403). Les ajouts proviennent de connaissances générales de l’univers, avec des pages de référence prévues et des positions à vérifier ; ils ne sont pas présentés comme le résultat d’une consultation réussie d’Internet.

Validation : dix corporations dans l’arbre, six lieux Arasaka, sélection/centrage/fiches, restauration d’une couche masquée lors du choix d’un lieu, changement de branche, Cynosure, état sans site, retour aux lieux généraux, navigation clavier, profils MJ/joueur et largeurs 390/768/1024 pixels sans débordement. Aucune erreur JavaScript.

## Carte — panneau droit et fenêtres de lieu

La section Corporations est placée dans la colonne droite de la carte sur ordinateur ; elle passe sous la carte sur petit écran. Le panneau descriptif permanent des districts et la liste « Lieux répertoriés » sont supprimés. Les filtres de recherche, district et type sont conservés.

Un clic sur un repère ouvre une fenêtre modale native avec le nom, le quartier, la corporation si applicable, la description et le lien de référence. Le choix d’un lieu dans l’arbre centre la carte et ouvre la même fenêtre. Fermeture par croix, Échap ou clic sur le fond extérieur ; le focus revient au repère ou à l’entrée de l’arbre. Les zones cliquables de deux repères proches ont été réduites pour éviter une interception au centre du cercle voisin.

Validation Chromium : disposition du panneau à droite, suppression des anciens panneaux, clic réel sur un cercle, ouverture depuis l’arbre, fermeture par les trois méthodes, retour du focus, ouverture clavier, fenêtre et page sans débordement à 390 pixels, accès MJ/joueur, aucune erreur JavaScript. Compilation réussie.

### Influence Arasaka — choix de campagne

À la demande du MJ, la surbrillance Arasaka couvre désormais tout City Center, le sud de Watson, le secteur du domaine Arasaka à North Oak et Santo Domingo (interprétation de « porto domingo »). Arasaka Waterfront et Northside restent inclus. Les contours complets de City Center et Santo Domingo reprennent ceux de la carte de référence ; les deux autres secteurs sont des polygones approximatifs. Ce périmètre est un choix de campagne, pas une affirmation supplémentaire de contrôle canonique.

Validation : compilation et contrôle dans Chromium des six zones et de leur interrupteur d’affichage.

### Influence Biotechnica — serres du sud-ouest

Le périmètre agricole de Biotechnica est recalé sur les grands champs de serres en bas à gauche de la carte fournie. Un second polygone couvre leur arrière-pays dans les Badlands du sud. Corpo Plaza reste inclus. Le repère « Biotechnica Flats — serres » se trouve désormais au cœur du secteur agricole sud-ouest. Périmètres d’influence de campagne et position approximative.

Validation : compilation, trois zones Biotechnica dans Chromium, position du repère, ouverture de sa fiche et interrupteur d’influence.

### Influence — Westbrook, nord de Watson et Trauma Team

Arasaka couvre désormais l’ensemble de Westbrook, ce qui englobe aussi le domaine Arasaka : l’ancien petit polygone du domaine est remplacé pour éviter une double opacité. SovOil conserve sa zone énergétique et ajoute la bande au nord de Watson. Trauma Team couvre les cinq districts urbains hors Pacifica : Watson, Westbrook, City Center, Heywood et Santo Domingo. Pacifica (donc Dogtown) et les Badlands sont exclus. Il s’agit d’une couverture médicale définie pour la campagne, pas d’une possession territoriale.

Validation : compilation, contrôle des contours et exclusions, sélection des trois couches dans Chromium et activation/désactivation de la surbrillance.

## Carte — Gangs et clans

La section « Gangs » apparaît sous « Corporations » dans la colonne droite. Elle contient les huit groupes majeurs de 2077 (Maelstrom, Tyger Claws, Valentinos, 6th Street, Voodoo Boys, Animals, Mox et Scavengers), puis le Barghest et les groupes nomades Aldecaldos/Wraiths, dont la nature est explicitement distinguée.

`gang-map-data.js` décrit onze groupes et 21 lieux affiliés. Chaque branche dépliable sélectionne une couche, affiche ses repaires/lieux et ses polygones d’influence. Le choix d’un lieu ouvre la fenêtre existante. Les options Repaire/Camp, Lieux et Influence sont indépendantes et distinctes des réglages des corporations. Sélectionner une corporation ou un gang désactive l’autre couche ; les périmètres de campagne des corporations sont conservés.

Les sources wiki n’ont pas pu être consultées : nouvelle requête sur `https://cyberpunk.fandom.com/wiki/Gangs` refusée par le proxy (CONNECT 403). Les données viennent donc de connaissances générales, avec références prévues, et restent à vérifier. Les positions et contours sont approximatifs. Les zones des Scavengers représentent une présence diffuse, celles des Animals des contrats, les camps nomades sont mobiles. Les établissements associés ne sont pas automatiquement des propriétés du groupe ; les changements possibles liés aux missions sont signalés.

Validation Chromium : onze groupes, 21 lieux, sélection de chaque couche et ouverture de sa fiche, interrupteurs repaires/lieux/influence, recherche et filtre de catégorie, bascule corporations/gangs, retour aux lieux généraux, profils MJ/joueur et largeurs 390/768/1024 sans débordement. Aucune erreur JavaScript. Compilation réussie.

## Carte — Merc, bars et fixeurs

La section « Merc » est placée sous Gangs. Elle propose une sélection de huit bars/points de rendez-vous : Afterlife, Lizzie’s Bar, El Coyote Cojo, Electric Orgasm, Heavy Hearts, Riot, Dicky Twister et Sunset Motel. Huit fixeurs ont leur branche : Rogue Amendiares, Regina Jones, Wakako Okada, Padre, El Capitán, Dino Dinovic, Dakota Smith et Mr. Hands.

`merc-map-data.js` associe les lieux et les secteurs de contrats. Les points de contact sont distingués des autres lieux par un losange et une option spécifique. Les options Points de contact, Bars/Rendez-vous et Réseau d’influence sont indépendantes de celles des corporations et gangs. La sélection d’une couche désactive les deux autres familles. Les mêmes lieux peuvent apparaître dans la sélection générale et chez leur fixer avec des identifiants propres à chaque branche, pour garantir le retour du focus après fermeture de la fiche.

L’influence d’un fixer représente ses contacts et sa zone habituelle de contrats, pas une possession territoriale. Rogue possède une portée transversale aux districts urbains ; les autres fixeurs sont associés à leur secteur habituel. Les points de Padre et d’El Capitán sont explicitement indicatifs. Le Coyote Cojo et le Sunset Motel ne sont pas présentés comme des bureaux officiels de leurs contacts. Heavy Hearts est lié à Phantom Liberty.

Les descriptions et coordonnées restent provisoires, avec des liens wiki de référence prévus, non vérifiés depuis cet environnement. La sélection n’est pas un inventaire exhaustif des lieux de 2077.

Validation Chromium : neuf branches (bars + huit fixeurs), repères et réseaux de chaque branche, fenêtres et retour du focus, options de visibilité, recherche/catégorie, retour aux lieux généraux, régression corporations/gangs, MJ/joueur et largeurs 390/768/1024 sans débordement. Compilation réussie, aucune erreur JavaScript.

## Photos des lieux corporatistes — récupération à valider

`place-images.js` ajoute un emplacement photo aux fenêtres des sites corporatistes. À l’ouverture seulement, le navigateur interroge l’API PageImages du Cyberpunk Wiki pour l’article du lieu, puis affiche son image principale avec un lien de référence. Aucune image générée ou photo de ville réelle n’est substituée. Les pages générales de corporation ne sont pas utilisées pour éviter d’afficher leur logo à la place d’un bâtiment ; les titres des pages de bâtiments sont des candidats qui restent à vérifier.

Les images doivent provenir d’un hôte HTTPS du domaine `wikia.nocookie.net`. Les échecs d’API, de chargement ou l’absence d’image affichent un message explicite, sans image cassée. La récupération est annulée à la fermeture de la fenêtre ; les délais API/image sont bornés. Les sites trop peu renseignés ne reçoivent pas de fausse référence photo.

**État réel : aucune photo Internet n’a été récupérée ni vérifiée.** Les requêtes à `cyberpunk.fandom.com/wiki/Arasaka_Tower` et à Wikimedia sont refusées par le proxy (CONNECT 403). La lecture du brouillon de configuration réseau échoue également. Il reste à autoriser `cyberpunk.fandom.com` et `static.wikia.nocookie.net`, vérifier les pages et les photos, puis idéalement conserver des références vérifiées ou des fichiers locaux avec leurs crédits. Le fonctionnement en direct dans le navigateur public dépend aussi de l’API, de ses règles CORS et de l’accès au CDN ; il n’est pas garanti par les tests simulés.

Validation effectuée : compilation et tests Chromium avec API/CDN simulés, chargement d’une image de test, attribution, fenêtre mobile, réponse réseau en échec, site sans référence photo et fermeture sans erreur JavaScript. Ces tests vérifient l’interface, pas l’existence des photos réelles.

### Photos des lieux de gangs

Le même composant photo équipe désormais les pop-ups des 21 lieux de gangs/clans. Dix-huit entrées ont une page de lieu candidate pour la récupération PageImages (All Foods, Totentanz, Clouds, Lizzie’s Bar, Black Sapphire, etc.). Les trois entrées uniquement rattachées à un personnage ou à un événement ne tentent pas d’afficher le portrait du personnage ou une image de quête comme s’il s’agissait du bâtiment : elles indiquent « Photo non référencée ».

Les mêmes limites réseau demeurent : aucune image réelle n’a été récupérée ni vérifiée. Les pages candidates, notamment les camps mobiles, restent à contrôler. Tests Chromium avec API/CDN simulés : photos et crédits Maelstrom/Mox/Barghest, repli pour lieu sans page adaptée, fenêtre mobile et fermeture. Compilation réussie.

### Photos des lieux Merc

Les fenêtres Merc utilisent désormais le même affichage photo que les lieux corporatistes et de gangs. Les huit lieux de rencontre possèdent une référence de page candidate ; cette référence est conservée quand un bar figure aussi dans la branche d’un fixer (Afterlife/Rogue, Electric Orgasm/Dino, Heavy Hearts/Mr. Hands, etc.). Les points de contact sans page de lieu adaptée affichent « Photo non référencée » plutôt qu’un portrait de fixer.

La récupération réelle reste dépendante de l’accès au wiki et du CDN, toujours non vérifiés depuis cet environnement. Tests simulés Chromium : Afterlife, Rogue, Heavy Hearts et Electric Orgasm avec attribution, repli du bureau de Regina sans portrait de substitution, fermeture et fenêtre mobile. Compilation réussie.

## Fiches de lieu — lore, illustrations et battle maps

Chaque repère de la carte (lieux généraux, corporations, gangs, Merc : 72 repères) ouvre une fiche reliée à l’une des 52 entrées de `place-lore.js`. Les repères qui désignent le même endroit partagent la même fiche, par exemple l’Afterlife général, la branche Bars et la branche de Rogue.

- **Illustration** : image du Cyberpunk Wiki, affichée depuis `static.wikia.nocookie.net` sans copie dans le dépôt, avec un lien vers la page du fichier. Le wiki refuse les images demandées avec le Referer d’un autre site : les balises utilisent `referrerpolicy="no-referrer"`. Il faut le réseau pour les voir. Pour les fixeurs, l’image est souvent leur portrait ; pour les corporations, leur fiche de base de données du jeu.
- **Histoire du lieu** et **Rumeurs & secrets** : textes rédigés en français à partir des pages du wiki, consultées le 14/12/2026. Les secrets mêlent éléments du jeu et propositions de campagne, signalées comme telles.
- **Battle map** : les cartes SVG du plateau (Afterlife, All Foods, Totentanz, docks) sont reliées automatiquement. Pour les autres lieux, le MJ peut ajouter une image depuis la fiche. Elle est réduite à 1 800 px, enregistrée en JPEG dans `fia-battlemap-<lieu>`, puis synchronisée avec la campagne. Un clic l’ouvre en plein écran, un second clic zoome.

### Connaissances activées par le MJ

Côté MJ, chaque bloc porte des cases J1 et J2. Par défaut, les joueurs voient l’histoire, mais ni les secrets ni la battle map. Les choix sont enregistrés dans `fia-place-knowledge-v1` et apparaissent en direct chez les joueurs, même fiche ouverte. Comme pour le glossaire, il s’agit d’un filtrage d’affichage et non d’un contrôle d’accès.

Vérification : `npm test` contrôle que les 72 repères ont une fiche, que les 52 fiches sont complètes et que les battle maps sont reliées. Les 52 images répondent 200 sans Referer. Parcours Chromium : fiche MJ avec illustration chargée, cases J1/J2, J1 limité à l’histoire, secrets et battle map reçus en direct par J1 après activation, J2 inchangé, ouverture plein écran, ajout d’une battle map par le MJ, mobile 390 px sans débordement, aucune erreur JavaScript.

## Fiche de personnage Cyberpunk RED

Onglet **Fiche RED** pour J1 et J2, et onglet **FICHES RED** côté MJ, qui affiche les deux fiches éditables. Chaque fiche est enregistrée sous `fia-red-sheet-j1` ou `fia-red-sheet-j2`. Elle est donc synchronisée avec la campagne : le MJ voit en direct les fiches des joueurs et peut, par exemple, retirer des PV, que le joueur voit aussitôt.

Contenu, selon les règles de base de Cyberpunk RED (`red-rules.js`) :

- Pseudo, rôle et rang de la capacité de rôle (les 10 rôles).
- Les 10 caractéristiques. PV max = 10 + 5 × arrondi supérieur de (CORPS + VOLONTÉ) / 2. Seuil de blessure grave = moitié des PV (−2 aux actions en dessous). Sauvegarde contre la mort = CORPS. Humanité max = EMP × 10, et l’EMP actuelle suit l’Humanité. Chance dépensable.
- 67 compétences en 9 groupes, avec leur caractéristique, la mention ×2 et les 13 compétences de base à 2. La base (car. + niveau) est un bouton qui lance 1d10 : un 10 ajoute un d10, un 1 en retranche un.
- PA tête et corps, armes, cyberware avec total de perte d’Humanité, eurodollars, réputation, points d’amélioration, blessures critiques, équipement et notes.

Les changements s’enregistrent à chaque modification de champ. Une mise à jour reçue pendant une saisie conserve le champ en cours. Quand CORPS ou VOLONTÉ changent, les blessures déjà subies sont conservées. L’ancienne fiche « caractéristiques maison » reste disponible dans les outils de campagne.

Vérification : `npm test` (formules de PV, dérivés, compétences, normalisation, blessures, jets). Parcours Chromium : saisie et recalcul, état gravement blessé, base et jet de compétence, armes et cyberware, fiche J1 visible par le MJ, dégâts du MJ reçus en direct par J1, persistance après rechargement, mobile 390 px, aucune erreur JavaScript.

## Règles condensées

Onglet **Règles** pour les joueurs et **RÈGLES** pour le MJ : un aide-mémoire très court des règles de base de Cyberpunk RED, rédigé en français à partir du livre de base fourni par le MJ. Le PDF n’est pas versionné dans le dépôt.

Dix sections dépliables : tests de compétence (DD, critiques, modificateurs, Chance), tour de combat, combat à distance (tir visé, automatique, suppression, fusil à pompe, explosifs, avec les tableaux de DD par portée), mêlée et bagarre, dégâts et armure, blessures et mort, soins, netrunning, Humanité et cyberware, réputation et progression. La recherche ignore les accents et combine les mots (par exemple « sauvegarde mort »). Les données sont dans `rules-data.js`.

## Navigation

Quatre menus, en bas sur mobile et à gauche sur ordinateur, chacun avec ses sous-menus en pastilles (`shell.js`) :

- Joueur : **Perso** (Fiche · Création · Contacts · Dossier), **Table** (Jets · Battlemap), **Ville** (Carte · Lieux · Market · Corpos), **Règles**.
- MJ : **Scénario**, **Table** (Jets · Battlemap · Fiches J1/J2), **Ville** (Lieux · Carte · Market · Corpos), **PNJ**, **Règles**.

La fiche RED commence par un en-tête (portrait, pseudo, rôle, jauges PV et Humanité, Chance, PA, eb) puis se découpe en cinq parties : État, Compétences (filtre « Entraînées / Toutes »), Équipement, Parcours, Notes. Le portrait est réduit à 240 px avant d'être enregistré dans la fiche. Le badge de synchro et le changement de profil sont dans la barre du haut.

## Création de personnage

Onglet joueur **Perso > Création** : un assistant en 8 étapes qui suit le livre de base (p. 42-118) et remplit la fiche RED à la fin.

1. Méthode : Streetrat (modèle du rôle), Edgerunner (un d10 par caractéristique, 86 points de compétences sur la liste du rôle) ou Sur mesure (62 points de caractéristiques de 2 à 8, 86 points sur toutes les compétences, 2 550 + 800 eb).
2. Pseudo et rôle (choix ou d10).
3. Parcours de vie : région culturelle et langue natale (niveau 4), personnalité, motivations, famille, amis / ennemis / amours (1d10 − 7), but. Chaque ligne a son dé, « Tout lancer » remplit les cases vides.
4. Parcours propre au rôle, avec ses tables conditionnelles.
5. Caractéristiques depuis les tableaux du rôle, puis PV, seuil grave, Humanité et Chance.
6. Compétences : points restants, coût double des ×2, minimum 2 pour les compétences de base.
7. Équipement du rôle avec les choix « ou », armure Armorjack léger PA 11, 500 eb, cyberware et perte d'Humanité.
8. Récapitulatif puis « Créer ma fiche » (confirmation si une fiche existe déjà).

Le brouillon est synchronisé (`fia-creation-<j1|j2>`) : on peut reprendre sur un autre appareil. Données dans `creation/` (`stat-templates.js`, `lifepath.js`, `packages.js`), logique pure dans `creation/model.js` (testée dans `tests/creation.test.mjs`), interface dans `creation/wizard.js`.

## Scénario (préparation MJ)

Menu **Scénario** du MJ : les actes sont des colonnes, les scènes des cartes. La bibliothèque (PNJ du bestiaire et contacts, rencontres, cartes, ambiances, lieux) se glisse sur une scène, ou dans un acte pour créer une scène. Les scènes, actes et PNJ se déplacent de la même façon ; « Retirer » apparaît en bas pendant le geste. Au doigt : appui long pour glisser, ou toucher un élément puis une scène.

Une scène ouverte montre sa carte (preset de la battlemap ou grille vide) : on y pose chaque PNJ sur sa case. **Lancer** prépare la battlemap (avec une carte : remplace la table ; sans carte : ajoute les PNJ à la table actuelle), cache les PNJ aux joueurs et démarre l'ambiance, au choix. « Annuler » remet la table précédente.

Données sous `fia-scenario-v1` (synchronisée, texte seulement : les cartes, portraits et ambiances sont référencés par identifiant). Règles pures dans `scenario/model.js` (testées), geste dans `scenario/drag.js`, interface dans `scenario/view.js`.

## Battlemap

Onglet **Table > Battlemap** : un plateau de jeu numérique partagé, dans l'esprit de Roll20.

- Le MJ dépose une image de carte (réduite à 2 048 px en JPEG pour la synchro), règle le quadrillage (nombre de cases en largeur, décalage horizontal et vertical) et ajoute des jetons PNJ et des repères numérotés : nom, couleur, caché aux joueurs ou visible, suppression.
- Chaque joueur place puis déplace son jeton (portrait de la fiche s'il y en a un) en le glissant ou en touchant une case. Toucher son personnage affiche ses zones de déplacement : marche (MOVE cases, en vert) et course (2 × MOVE, en jaune). Pendant le glissé, la distance s'affiche en cases et en mètres, avec l'allure (marche, course ou trop loin). Règles du livre : 1 case = 2 m, une diagonale compte pour 1 case.
- Outil « 📏 Mesurer » pour toute distance, zoom à la molette ou au pincement, déplacement de la carte au doigt, bouton ⤢ pour revoir toute la carte. Le MJ peut bouger tous les jetons ; un joueur ne bouge que le sien.
- Synchro : la carte et les jetons du MJ sous `fia-table-map-v1`, la position de chaque joueur sous `fia-table-pos-<j1|j2>` (pas de conflit quand deux joueurs bougent en même temps).

**Personnages et simulation de combat.** Les jetons sont des personnages : chaque joueur pose le sien (tiré de sa fiche RED) et le MJ ajoute des PNJ avec un profil de combat du livre (Boosterganger, Road Ganger, Agent de sécurité, Garde du corps, Netrunner, Chef reclaimer, Officier de sécurité, Outrider), avec nom et portrait possibles depuis la bibliothèque PNJ.

- Toucher un personnage ouvre sa fiche rapide dans une bulle flottante, déplaçable par sa poignée (elle se place d'elle-même pour ne pas cacher le personnage ; × la ferme) : PV, PA tête/corps, marche/course, esquive, état, armes (avec leur base d'attaque). Les joueurs voient seulement l'état des PNJ, pas leurs PV.
- Choisir une arme dessine sa portée en anneaux colorés selon le DD de chaque tranche (vert facile → rouge très difficile, « Mêlée » au contact) et affiche au-dessus de chaque cible le DD selon la distance (tableau de portée du livre), ou l'esquive adverse en mêlée, ✕ si hors de portée. Toucher une cible prépare l'attaque : distance, tranche de portée, base + d10 contre DD, tir automatique si l'arme le permet.
- « 🎲 Attaquer » lance le jet (critiques sur 10 et 1), les dégâts, retire l'armure (moitié en mêlée) et ajoute 5 en blessure critique (deux 6). Rien n'est appliqué tant qu'on ne touche pas « Appliquer les dégâts » : on peut simuler son tour. Appliquer retire les PV et use l'armure de 1. Chaque attaque part dans le journal des jets du MJ.
- **Grenades et explosifs** (p. 173-174, 177, 344-346). Les grenades s'équipent sur la fiche (Équipement > « + Grenade » : type et nombre ; achetées au Market, elles s'empilent par type). Sur la battlemap, chacune se lance (🧨, DEX + Athlétisme, 25 m maximum, DD du lance-grenades) et le nombre baisse sur la fiche. Les PNJ ont une grenade explosive. Les lance-grenades et lance-roquettes de la fiche marchent pareil.
  - On vise une case, et l'explosion touche une zone de 5 × 5 cases (10 × 10 m). Les dégâts sont lancés une seule fois, puis l'armure du corps s'applique à chaque cible.
  - Les personnages REF 8+ peuvent esquiver hors de la zone en battant le jet. Un décor protège sa cible si l'explosion ne le détruit pas, et les décors dans la zone prennent les dégâts.
  - Raté : l'explosif dévie dans le carré de 10 m (le livre laisse le MJ choisir, ici c'est tiré au hasard).
  - Types de grenade : explosive, perforante (use l'armure de 2), incendiaire (la cible prend feu : 2 PV à chaque fin de tour, une action pour s'éteindre), flashbang, lacrymogène, poison, biotoxine, somnifère (jet de Résistance), IEM (jet de Cybertech), fumigène (zone enfumée 1 minute, −4 pour tirer dedans ou au travers).
- **Cyberware** (p. 111-116), lu dans la liste de la fiche :
  - Kerenzikov : +2 à l'initiative. Sandevistan : une action pour +3 à l'initiative.
  - Armure sous-cutanée (PA 11) ou Skin Weave (PA 7) : sur la tête et le corps, sans cumul avec l'armure portée.
  - Armes de cyberbras (Wolvers, Rippers, Big Knucks, Scratchers, Slice 'n Dice, Cybersnake, lance-grenades rétractable) : ajoutées aux armes.
  - Lunette de visée : +1 aux tirs visés. Éditeur de douleur : annule le malus de blessure grave.
  - Les PNJ du livre ont leurs bases d'Athlétisme, de Résistance et de Cybertech, le Kerenzikov de l'officier et la lunette de l'Outrider.
- **Tirs visés** (p. 170) : tête (dégâts qui passent l'armure de tête × 2), objet tenu (la cible le lâche) ou jambe (jambe cassée), avec −8. Impossible en tir automatique.
- **Animations**. Le d10 roule avant le résultat ; un tir laisse une traçante (une entaille en mêlée), l'impact affiche les dégâts, le jeton touché tremble et la carte bouge. Une grenade part en cloche puis explose sur 5 × 5 cases. Les autres appareils voient les mêmes animations (journal synchronisé) et le téléphone du personnage touché vibre. Désactivées si le système demande moins d'animations.
- **CdT 2** (p. 169-171). Une arme de cadence 2 (pistolets sauf très lourds, armes de mêlée, mains nues, ou CdT 2 écrite sur la fiche) permet deux attaques simples par action, avec la même arme ou une autre de CdT 2, en bougeant entre les deux. Tir visé, rafale, explosif ou arme de CdT 1 : toute l'action.
- **États** (p. 187-188, 344-346). Une flashbang ratée rend aveuglé 🙈 et assourdi 🔇, une lacrymogène aveuglé, une somnifère inconscient 💤. Une icône s'affiche sur le jeton et l'état sur sa fiche rapide ; le MJ peut aussi les poser ou les retirer à la main. Aveuglé : −2 aux attaques à distance. Assourdi : après plus de 4 m à pied dans un tour, pas de mouvement au tour suivant. Inconscient : ne peut ni agir ni bouger, son tour est passé, il se réveille s'il est blessé. En combat, un état dure 1 minute (20 rounds) ; « Fin du combat » les efface.
- **Mode combat** (livre p. 168-169). Une fois les jetons et les PNJ posés, le MJ touche « ⚔ Combat ». L'initiative est lancée pour tous (REF + 1d10) et l'ordre du tour s'affiche en haut, avec le round et le personnage actif. Le MJ termine le combat avec « ■ Fin du combat ».
  - Pendant son tour, on voit son action restante (1) et son déplacement restant (MOVE cases). Les zones marche / course suivent ce qui reste.
  - « 🏃 Courir » utilise l'action pour un second mouvement. Attaquer utilise l'action.
  - Hors de son tour, un joueur ne peut ni bouger ni attaquer. Le MJ peut toujours replacer un jeton.
  - « Fin du tour » propose « 🛡 À couvert », « 🎯 Tenir une ligne » (retenir son action avec une arme choisie, possible seulement si l'action n'a pas servi) ou « Rien ». L'icône s'affiche sur le jeton et dans l'ordre du tour, et la posture prend fin au début du tour suivant du personnage.
  - Si un déplacement traverse la ligne de mire d'un ennemi qui tient une ligne (à portée de son arme, sans décor intact entre eux), une alerte prévient. En validant, son tir part aussitôt depuis la première case vue. Le résultat s'affiche, les dégâts sont appliqués à la demande et le tir va au journal.
  - L'état du combat est synchronisé sous `fia-table-init-v1`. La logique pure est dans `battle/turn.js` et `battle/gear.js` (testées dans `tests/turn.test.mjs` et `tests/gear.test.mjs`).

**Décors et couverture (livre p. 182-183).** Avec « 🧱 Poser », le MJ a une palette des 11 couvertures du livre (acier, pierre, verre blindé, béton, bois, plâtre/plastique, épais ou fin, avec leurs PV ; le plâtre fin n'est pas une couverture). On glisse un matériau sur une case, ou on le touche puis on peint plusieurs cases d'un glissé ; la gomme retire, un bloc se déplace en le glissant, et la bulle du décor permet de changer le matériau, ajuster ou réparer les PV, supprimer.

- Une case de décor intacte bloque le passage. Trait plein = épais, pointillé = fin, ✕ = détruit (ne protège plus).
- Si un décor intact coupe la ligne de vue entre le tireur et la cible, la cible est à couvert (🛡 au-dessus d'elle) : le tir touche le décor, sans armure, et l'excédent de dégâts est perdu. L'acier ne craint ni la bagarre ni les arts martiaux (cyberbras ou CORPS 10+ : au MJ de trancher). Pas de couverture partielle.
- Les décors sont enregistrés avec la carte (`fia-table-map-v1`).
- Bouton « 👁 Décors » (joueurs et MJ) : afficher ou masquer les décors sur son appareil. C'est un réglage d'affichage : la couverture continue de compter dans les attaques (🛡).

Logique pure dans `battle/model.js`, `battle/combat.js` et `battle/cover.js` (testées dans `tests/battle.test.mjs`, `tests/combat.test.mjs` et `tests/cover.test.mjs`), interface dans `battle/table.js`.

## Black market

Onglet **Ville > Market** (joueurs et MJ) : le Night Market du livre de base (« The New Street Economy »), avec les prix officiels. Huit catégories : armes, munitions, armures, substances, électronique, survie, cyberware, mode.

- Chaque quartier a son marché et ses spécialités (Kabuki à Watson, camps nomades des Badlands…). Le stock du jour est tiré au hasard mais de façon reproductible (quartier + jour), donc identique sur tous les appareils.
- Quantités limitées par jour selon le prix (beaucoup de petits articles, un seul objet de luxe). Les achats de chaque joueur sont enregistrés sous `fia-market-buys-<j1|j2>` et décomptés du stock.
- Acheter (deux touches) débite les eb de la fiche RED et y ajoute l'objet : arme dans les armes, implant dans le cyberware avec sa perte d'Humanité, le reste dans l'équipement.
- Le MJ place le groupe dans un quartier (● dans la liste des joueurs), voit le journal des achats du jour, et « ☀ Nouveau jour » renouvelle les stocks de tous les quartiers (`fia-market-v1`).

Catalogue dans `market/catalog.js`, logique pure dans `market/model.js` (testée dans `tests/market.test.mjs`), interface dans `market/market.js`.

## Jets

Onglet joueur **Jets** : un d10 animé au centre. En bas, on choisit le type de lancer (Combat, Survie et soins, Rôle et réputation, un groupe de compétences ou Caractéristiques), puis l'action. L'app affiche directement caractéristique + compétence (avec le malus de blessure éventuel) et lance le dé en touchant le bouton ou le dé lui-même. Critiques sur 10 et 1, sauvegarde contre la mort (1d10 ≤ CORPS). Pas de DD ni de jet opposé : la table s'en charge.

Le bouton « ☆ Ajouter aux favoris », sous le nom de l'action au-dessus du dé, la met en favori : les favoris (`fia-roll-favorites-<j1|j2>`, synchronisés) apparaissent dans un menu à gauche du dé avec leur base, et un toucher sélectionne l'action.

Chaque jet part dans le journal partagé (`fia-roll-log-v1`, synchronisé) que le MJ suit en direct dans **Table > Jets**. Le type d'arme se règle dans la fiche RED ou au premier jet d'attaque. Logique pure dans `roll-model.js` (testée), interface dans `roll-assistant.js`.

## Interface joueur — trois onglets

La navigation principale propose désormais Personnage (accueil), Relations et Carte. L’accueil affiche un cadre de personnage avec portrait, prénom, nom, surnom, classe, indicateurs PV/fonds et aperçu des trois premières relations. Le bouton « Modifier le dossier » ouvre l’édition de l’identité et l’import d’un portrait PNG/JPG/WebP de 1 Mo maximum ; le portrait reste sur le navigateur et peut être retiré.

L’onglet Relations fournit un carnet éditable : nom, rôle, type de lien (Contact/Allié/Rival/Famille/Neutre), affiliation et notes. Ajout, modification et suppression sont conservés séparément pour J1/J2. Nyx est un contact de démonstration initial, modifiable ou supprimable.

`player-ui.js` gère l’affichage et les formulaires. Les anciennes sauvegardes sont normalisées sans supprimer PV, argent, notes, caractéristiques, missions ou messages. L’ancien nom de personnage devient le surnom et le rôle devient la classe. Prénom et nom sont laissés vides plutôt qu’inventés. Les champs historiques nom/rôle restent synchronisés pour les fiches et l’aperçu MJ.

Les outils précédents (fiche complète, glossaire, opérations et communications) sont accessibles depuis le menu secondaire « Outils de campagne » à l’accueil. Le troisième onglet conserve la carte interactive avec corporations, gangs, Merc et fenêtres de lieu. L’interface MJ conserve ses outils.

Les portraits et relations restent locaux au navigateur, sans synchronisation entre appareils. Les erreurs de stockage sont signalées et la dernière identité conservée est restaurée en mémoire si l’écriture échoue.

Validation Chromium : trois onglets, récupération d’une sauvegarde ancienne, édition identité et portrait avec rechargement, conservation des anciennes valeurs, carnet de relations complet et aperçu à l’accueil, isolation J1/J2, accès carte/glossaire/MJ, affichage mobile sans débordement et aucune erreur JavaScript. Compilation réussie.

## MJ — bibliothèque PNJ et ajout aux relations

Le nouvel onglet « PNJ / Personnages » permet de créer, modifier et supprimer des PNJ : prénom, nom, surnom, classe/rôle, affiliation, portrait local, présentation partagée et notes MJ. La bibliothèque commence vide et est stockée dans `fia-npcs-v1`. Les portraits reprennent la validation PNG/JPG/WebP et la limite de 1 Mo de l’interface joueur.

Chaque fiche propose « Ajouter à J1 » et « Ajouter à J2 ». L’action copie le PNJ dans le carnet du joueur avec un identifiant source stable. Une seconde action affiche « Actualiser » et met à jour la présentation sans doublon ; le type de relation et les notes personnalisées du joueur sont conservés. Les notes MJ ne sont jamais copiées aux profils joueurs. Les portraits apparaissent également dans les cartes de relations. La modification d’une relation côté joueur conserve son lien au PNJ.

Les relations sont des copies : modifier un PNJ ne met pas automatiquement toutes les fiches à jour, il faut utiliser le bouton Actualiser du joueur concerné. Supprimer le PNJ de la bibliothèque ne supprime pas les relations déjà créées. Les erreurs de stockage sont signalées. Un fichier PNJ illisible n’est pas écrasé.

Les actions concernent uniquement les profils de la même origine et du même navigateur. Les onglets joueurs ouverts se mettent à jour via les événements de stockage lorsqu’aucun formulaire n’est ouvert. Un ajout MJ survenu pendant la saisie d’une relation manuelle est conservé lors de l’enregistrement du joueur. Aucune synchronisation entre appareils et aucune authentification : les notes MJ sont exclues de la copie, mais le stockage local n’est pas une protection d’accès.

`npc-ui.js` gère la bibliothèque et ses actions. Validation Chromium sur deux onglets : CRUD PNJ, portrait et rechargement, ajout à chaque joueur, prévention des doublons, exclusion des notes MJ, conservation des annotations, modification de relation conservant le lien au PNJ, actualisation inter-onglets, ajout simultané d’une relation manuelle et d’un PNJ, affichage mobile, suppression conservant les relations et aucune erreur JavaScript. Compilation réussie.

## Contacts du nouveau fixer de l’Afterlife

`afterlife-npcs.js` fournit cinq fiches pour le joueur qui a repris le rôle de Rogue : Emmerick (sécurité), Nix (netrunning), Crispin Weyland (équipes mercenaires), Lena « Ledger » Voss (contrats/intendance, originale) et Imani « Switch » Diallo (transport/extraction, originale). Les trois premiers sont des personnages de l’univers adaptés à la campagne ; toutes les relations antérieures décrites avec le joueur et toutes les accroches MJ sont des créations de campagne. Claire Russell n’est pas incluse : l’utilisateur l’a déjà créée.

Le lot est ajouté automatiquement à la première ouverture de la bibliothèque MJ après mise à jour. Les PNJ existants sont conservés ; les noms et identifiants sont comparés pour éviter notamment de doubler un Nix déjà ajouté manuellement. Le marqueur `fia-npc-pack-afterlife-v1` empêche de réinstaller le lot à chaque ouverture : les modifications et suppressions du MJ sont respectées. Aucun joueur n’est choisi automatiquement, son profil n’ayant pas été précisé ; les boutons Ajouter à J1/J2 restent disponibles.

Chaque fiche comprend une présentation partageable, une relation de travail déjà établie avec le nouveau fixer et une accroche privée au MJ. Les notes MJ ne sont pas copiées lors de l’ajout aux relations.

Validation Chromium : cinq ajouts sans modifier Claire, absence de doublon à la réouverture et avec un Nix existant, ajout de Nix à J1 sans ses accroches MJ, conservation d’une modification de Ledger, suppression persistante de Switch et affichage mobile sans débordement. Compilation réussie.

## Fixeurs dans la bibliothèque PNJ

`fixer-npcs.js` ajoute les huit fixeurs de la carte : Rogue, Regina Jones, Wakako Okada, Padre, El Capitán, Dino Dinovic, Dakota Smith et Mr. Hands. Les présentations reprennent leurs rôles et secteurs ; les accroches MJ sont des propositions originales de campagne. Rogue est explicitement décrite comme ayant laissé sa place centrale à l’Afterlife au PJ, sans imposer son décès ou son absence.

Le lot est installé une seule fois à l’ouverture de MJ → PNJ (`fia-npc-pack-fixers-v1`). Le mécanisme commun `installNPCPack` conserve les PNJ existants et utilise aussi des alias pour éviter de doubler une fiche déjà nommée Padre ou El Capitan. Claire et les cinq contacts précédents sont conservés. Les modifications et suppressions sont respectées. Aucun joueur n’est affecté automatiquement : les boutons Ajouter / Actualiser J1/J2 sont disponibles.

Validation Chromium : présence des huit fixeurs, préservation de Claire et d’une Wakako personnalisée, absence de doublon en bibliothèque et en relation, exclusion des accroches MJ, persistance des modifications/suppressions et affichage mobile sans débordement. Compilation réussie, aucune erreur JavaScript.

## Plateau MJ — préparation locale et publication statique

Le plateau fonctionne sur GitHub Pages, sans serveur applicatif, compte externe ni abonnement. Node et Vite servent uniquement au développement et à la compilation. Les fichiers compilés suffisent pour les joueurs.

### Préparer depuis le navigateur MJ

1. Ouvrir **MJ → Plateau / Lieux** et créer un lieu : nom, description partagée, carte, musique et vidéo. Les adresses doivent pointer vers des fichiers accessibles aux joueurs. Une page YouTube n’est pas une URL vidéo directe.
2. Pour des médias personnels, les ajouter au projet dans `public/cartes/`, `public/musiques/` ou `public/videos/`, puis utiliser leur chemin, par exemple `/CyberpunkApp/cartes/afterlife.webp`. Ces fichiers devront être publiés avec le site. Une adresse de fichier sur votre ordinateur ne fonctionne pas chez les joueurs.
3. Cocher **Inclure ce lieu dans le prochain export destiné aux joueurs**. Les lieux non cochés restent des brouillons locaux. Les notes MJ sont toujours exclues de l’export ; ne pas mettre d’informations privées dans les descriptions partagées ou les médias publiés.
4. Choisir le lieu d’accueil, puis **Exporter le plateau**. Le fichier téléchargé s’appelle `plateau.json`. Ce téléchargement ne modifie pas le site en ligne.
5. Remplacer le fichier du projet `public/plateau.json` par ce téléchargement, puis publier le site comme indiqué ci-dessous.

Les brouillons et notes MJ restent dans le localStorage du navigateur (`fia-plateau-v1`). Les lieux de l’ancien prototype sont conservés mais ne sont pas inclus par défaut. **Reprendre le contenu publié** remplace le brouillon après confirmation, sans récupérer les notes privées qui n’ont jamais été publiées. Les anciens fichiers de sessions serveur ne sont plus utilisés. L’export public n’est pas une sauvegarde des notes privées.

### Publier sur GitHub Pages à chaque modification du dépôt

Le workflow `.github/workflows/pages.yml` est déclenché automatiquement à chaque push sur `main`, ou manuellement depuis GitHub Actions. Enregistrer un lieu dans le navigateur ou exporter son fichier reste local : il faut envoyer le fichier au dépôt pour déclencher la publication.

1. Envoyer le code et le fichier `public/plateau.json` vers le dépôt GitHub. Pour remplacer le JSON depuis le site GitHub, ouvrir [le dossier public](https://github.com/matthieupicaultetude-max/CyberpunkApp/tree/main/public), puis **Add file → Upload files**. Téléverser `plateau.json` et enregistrer la modification. Ajouter aussi les médias personnels utilisés.
2. Une seule fois : dans [Settings → Pages](https://github.com/matthieupicaultetude-max/CyberpunkApp/settings/pages), choisir **Source → GitHub Actions**. Cela remplace l’ancien mode de publication depuis la branche `gh-pages`.
3. Chaque modification envoyée sur `main` déclenche la compilation et le déploiement. Suivre le résultat dans [Actions → Publier le site sur GitHub Pages](https://github.com/matthieupicaultetude-max/CyberpunkApp/actions/workflows/pages.yml). **Run workflow** permet aussi de relancer une publication manuellement. Attendre que le déploiement réussisse.
4. Les joueurs ouvrent le lien habituel du site, vont dans **Plateau**, puis rechargent la page ou cliquent **Actualiser le contenu**. Ils voient uniquement la version publiée. Le premier lieu ou le lieu d’accueil s’affiche et chaque joueur peut choisir un autre lieu publié et lire ses médias.

Il n’y a ni code de session, ni commandes de lecture à distance, ni diffusion en direct. Changer le lieu dans l’aperçu MJ ne change pas l’écran des joueurs. Tous les lieux inclus dans le fichier publié sont publics. Le service worker ne met pas `plateau.json` en cache : la mise à jour du plateau nécessite un accès réseau. Si une actualisation échoue, le dernier contenu chargé dans l’onglet reste affiché avec un message d’erreur.

### Validation

`npm test` vérifie le format public, le filtrage des lieux, l’exclusion des notes MJ et la validation des adresses. `npm run build` génère le site statique ; `npm run preview` permet de le tester au chemin `/CyberpunkApp/`.

`node tests/plateau-smoke.mjs` vérifie le parcours avec deux contextes Chromium isolés et un fichier public simulé : préparation locale, export, rafraîchissement joueur, persistance, mobile et erreurs réseau. Le serveur de prévisualisation doit être démarré. Ce parcours nécessite Playwright et Chromium ; `PLAYWRIGHT_MODULE`, `CHROMIUM_PATH` et `TEST_BASE_URL` permettent de sélectionner les outils et le site à tester. Aucun serveur de sessions ni FFmpeg n’est nécessaire.

### Plateaux de campagne disponibles

L’Afterlife et trois lieux Maelstrom sont inclus dans `public/plateau.json`. All Foods est, selon les indications du MJ, une usine de nourriture suspecte occupée par le gang et utilisée comme entrepôt de cadavres humains destinés aux Scavengers. Le Totentanz est un club avec grande scène, coulisses et ambiance hardcore électronique originale à 180 BPM. Les docks sont de simples quais d’entrepôts clandestins. Ces adaptations de campagne ne sont pas présentées comme des plans officiels ou des informations canoniques vérifiées. Les cartes SVG et les boucles audio de 32 secondes sont des créations originales.

À la demande du MJ, ne plus générer de vidéos pour les plateaux : les vidéos seront fournies par l’utilisateur. La précédente vidéo générée de l’Afterlife a été retirée. Les champs vidéo restent disponibles pour accueillir les fichiers fournis ultérieurement.

## Évolution des personnages

Fiche → **Évolution** : les points d’amélioration (livre p. 409-411) achètent le niveau suivant d’une compétence (20 × niveau, 40 × si difficile) ou de la capacité de rôle (60 × rang), un niveau à la fois. Le MJ distribue les points de fin de séance depuis Table → Fiches, à un joueur ou aux deux. La dernière opération est annulable. Règles dans `progression.js`, historique dans le champ `progress` de la fiche.

# Journal des versions

Toutes les évolutions notables de GL HUB sont répertoriées dans ce document, dans l'ordre chronologique.

Le format est inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/) et le versionnage suit les principes de [Semantic Versioning](https://semver.org/lang/fr/).

Les anciennes fonctionnalités sont conservées dans l'historique lorsqu'elles ont réellement existé, même si elles ne sont plus disponibles aujourd'hui.

---

## [Non publié] - Depuis le 1er décembre 2026

### Ajouté

- **Interface refaite sur toutes les pages.** Grand bandeau de couleur qui prolonge la barre du haut, titres en grand, listes séparées par des traits, angles nets ; peu de couleurs (bleu et blanc en clair, bleu nuit et jaune en sombre, jaune pour les échéances). Couleurs et éléments communs dans `STYLES/commun/style-gl.css`. Les cinq pages de matières partagent `STYLES/pages/matiere.css`. Les feuilles de style remplacées ont été supprimées.
- **Page `l1-2025-2026.html`** : la L1 2025-2026 ouvre une page où l'on choisit sa matière, à la place de la barre latérale (supprimée de toutes les pages).
- **Police Schibsted Grotesk** (licence libre OFL), servie par le site depuis `MEDIAS/polices/`.
- **Accueil connecté « Ma journée »** (`tableau-bord.js`) : cours du moment, journée heure par heure, devoir ou TD à rendre pendant ce cours, prochaines échéances, documents du cours et question à l'assistant.
- **Devoirs, examens et informations de classe, en L1 et en L2.** Page `infos.html` (à venir, historique daté, recherche, ajout à l'agenda) et page `annoncer.html` pour le responsable et l'administrateur (publier, modifier, annuler). Une annonce annulée ou passée reste dans l'historique ; seul l'administrateur peut la supprimer. Code partagé : `JS/commun/annonces.js`. Nécessite les tables `annonces_classe`, `annonces_faites` et `preferences_notifications` ; sans elles, les pages affichent « Bientôt disponible ».
- **Devoir et TD à rendre séparés.** Un devoir est une épreuve en classe, surveillée, à une date et une heure ; un TD à rendre a une date limite et une case « Fait ». Adresse directe : `infos.html#td`.
- **Notifications et rappels** pour ces annonces, avec le choix de ce qui prévient dans le profil (`preferences-notifications.js`).
- **Clés d'IA personnelles, facultatives** (`cles-ia.js`, `cles-ia-profil.js`) : dans le profil, l'étudiant peut ajouter la clé de zéro à sept IA (Groq, Cloudflare, OpenRouter, Gemini, Mistral, DeepSeek, OpenAI). La suivante prend le relais quand une limite est atteinte, puis l'assistant commun. Les clés restent dans le navigateur, même après une déconnexion ; l'étudiant les supprime dans son profil. Un guide pas à pas explique comment créer chaque clé.
- **Assistant sur toutes les matières de la L1 2025-2026** : Langage C, Technologies Web, Système d'exploitation et Base de données, en plus de l'algorithmique. Le champ de question propose un exemple propre à chaque matière.
- **Fiches pour comprendre les matières de L2** (`fiches-l2.html`) : dix fiches avec l'idée principale, des exemples, les pièges fréquents et des questions à réponse cachée. Le bouton « Comprendre la matière » les ouvre depuis l'espace L2.
- **Bouton « Modifier » à côté de chaque document**, pour l'administrateur et le responsable : corriger le nom sans supprimer le fichier ni le déposer à nouveau. Code partagé : `modifierTitre` dans `l2-outils.js`.
- **Page « Offre-moi un café »** (`don.html`) : don libre, envoyé directement par Wave ou Orange Money. Visible seulement des étudiants acceptés dans une classe. Le numéro est chiffré en base et masqué à l'écran ; il se copie. Nécessite la fonction SQL `numero_don`. Entrée dans le menu et sur la page À propos. Aucun avantage en échange, aucun paiement ne passe par le site.
- **Classes rangées par niveau, puis par filière** dans le menu, sur l'accueil, dans le tableau de bord et dans la barre de l'administration : Licence 1, Licence 2… et leurs filières, puis les anciennes promotions.
- **Bouton « Ajouter une classe »** (tableau de bord de l'administrateur) : crée une classe de n'importe quel niveau (L1 à M2) et filière, avec son adresse et sa page d'administration. Une classe vide peut être supprimée, depuis le tableau de bord ou sa page. Nécessite les fonctions SQL `ajouter_classe` et `supprimer_classe`.
- **Bouton « Nouvelle année scolaire »** (tableau de bord de l'administrateur) : à partir du 1er juillet, il crée les classes de l'année suivante avec les mêmes matières et range les anciennes dans les archives. Le site lit les classes dans la base, plus dans une liste écrite en dur. Nécessite les fonctions SQL `nouvelle_annee` et `annuler_annee`.
- **Lecture automatique par l'assistant** (`lecture-assistant.js`) : au dépôt d'un PDF, d'un document Word ou PowerPoint ou d'un fichier de code, l'assistant lit le texte et peut répondre dessus. La liste indique les documents lus ; « Faire lire » relance la lecture. Les corrigés sont refusés. Nécessite les fonctions SQL `ia_importer` et `ia_lectures`.
- **Emploi du temps à l'échelle des heures** sur grand écran, avec les échéances au-dessus de chaque jour.
- **Menu de l'étudiant connecté** : Ma journée, Infos, Semaine, Matières et Classes. Les liens mènent à sa classe.
- **Menu étudiant dans une barre latérale à gauche**, qu'on peut afficher ou cacher : logo, recherche, menu, classes et compte. En haut, il ne reste que la cloche et le thème. Elle remplace le menu du haut, le panneau « Classes » à trois colonnes et les feuilles « Classes » et « Plus » du téléphone.
- **« À propos » et « Contact »** dans la barre latérale, sur tous les écrans ; la page « À propos » présente l'auteur du projet.
- **Une adresse par classe** : `espace-l1-gl-2026-2027.html`, `espace-l2-gl-2026-2027.html`, et de même pour l'emploi du temps, les infos, l'accès et la gestion. Les anciens liens restent valides.
- **Page `404.html`** pour une adresse introuvable ; elle fait aussi marcher les adresses de classe avec Live Server.
- **Raccourcis en bas sur téléphone** : Devoirs, Examens, robot de l'assistant, Cours et TD, à la place des onglets qui répétaient le menu. Pour un visiteur : cours gratuits et connexion. Adresses directes : `infos.html#devoirs`, `infos.html#examens`, `espace-l2.html#cours`, `espace-l2.html#td`.
- **Tableaux de bord de l'administration** : chiffres clés, inscriptions par semaine, état de chaque classe et recherche d'un étudiant ; onglets dans les espaces L1, L2 et la gestion de classe. Code partagé : `JS/commun/tableau.js` et `STYLES/commun/tableau.css`.
- **Messagerie privée entre l'administrateur et les utilisateurs.** Mise en place d'un système de messages privés accessible depuis le profil utilisateur et d'une interface dédiée côté administration.
- Gestion des messages non lus avec la fonction `support_non_lus`.
- Actualisation des messages et des indicateurs grâce à Supabase Realtime.
- **Page de présentation du projet.** Ajout de `apropos.html` pour présenter GL HUB, son origine, ses fonctionnalités et ses perspectives.
- **Nouvelle barre de navigation étudiant.** Construite par `nav-etudiant.js` et `STYLES/nav.css` (variables de `theme.css` uniquement). Sur ordinateur : logo, menu centré, recherche, cloche, thème et avatar à initiales avec son petit menu. Sur téléphone : barre fine en haut, cinq onglets fixes en bas (Accueil, Classes, Recherche, Profil, Plus) et feuilles « Classes » et « Plus » qui montent du bas.
- **Panneau « Classes » à trois colonnes** : « Par niveau », « Année académique » (avec l'étiquette « Gratuit » sur l'archive) et « Par matière », avec une phrase précisant que les matières concernent la L1 Génie Logiciel 2025–2026. Les classes sont lues dans la table Supabase `classes`, avec repli sur la liste du fichier `classes-nav.js`.
- **Nouvelle navigation d'administration.** `admin-nav.js` et `STYLES/admin-nav.css` : barre latérale repliable (état mémorisé), titre de la section, cloche et thème en haut, onglets Étudiants, Messages, L2 et Plus sur téléphone.
- **Hook Git `outils/pre-commit`** : lance `verifier-nav.py` avant chaque commit et annule le commit si une page est mal branchée (contournable avec `--no-verify`).
- **Page `admin-l1.html`.** Espace d'administration de L1, identique à celui de L2 : dépôts à valider, demandes en attente, matières, membres, ressources publiées et historique. Les deux pages partagent `JS/administration/admin-l2.js` (la classe vient de `<body data-classe>`), et la barre admin affiche « Espace L1 » et « Espace L2 ».
- **Outils** : `outils/migrer-nav.py`, `outils/migrer-admin-nav.py` et `outils/verifier-nav.py` (migration et vérification des pages), ainsi que deux diagnostics SQL en lecture seule dans `outils/sql/`.

### Modifié

- **Domaine officiel : `https://www.glhub.app`.** Le domaine personnalisé acheté pour le projet devient l'adresse officielle à communiquer.
- Redirection de l'ancienne adresse Vercel vers le domaine personnalisé.
- Mise à jour de la documentation pour mentionner le domaine officiel.
- Amélioration des métadonnées SEO et Open Graph sur les pages publiques.
- Ajout de `sitemap.xml` et de `robots.txt`.
- Mise à jour des titres et métadonnées de la page de présentation et des pages concernées.
- Adaptation des espaces L1 et L2 : les deux espaces actifs disposent des mêmes fonctionnalités générales.
- **Lien « Administration » de l'espace d'une classe** : il mène à la page d'administration de la classe (`pageAdmin` dans `JS/navigation/classes-nav.js`, donc `admin-l1.html` pour L1) au lieu de la page de gestion réduite `gestion-classe.html` (qui reste utilisée par les responsables).
- **Page d'accueil :** les trois cartes (L1 et L2 2026–2027, archive L1 2025–2026) utilisent le même constructeur. Même mise en page, même bouton « Accéder à cet espace » et même comportement que le menu « Classes ».
- **Archive L1 2025–2026 :** elle est présentée comme les autres classes dans les menus et sur la page d'accueil, avec l'étiquette « Gratuit ». Ses cours restent dans les pages de matières (`espaceMigre: false` dans `classes-nav.js`).
- **Bouton « Installer l'application » :** il se trouve dans la barre latérale.
- Le cache du service worker passe à `glhub-v6` pour déclencher le message « Nouvelle version disponible ».
- Les pages incluent `viewport-fit=cover` pour gérer la zone sûre des iPhone sous la barre d'onglets.
- **Accès aux ressources de l'archive :** retrait de l'exigence de paiement du flux `resource-access`. Les utilisateurs authentifiés peuvent accéder aux ressources concernées sans paiement. Les contrôles d'accès côté serveur restent appliqués.
- Les notifications et les fonctionnalités de messagerie sont distinguées : les notifications pédagogiques restent disponibles indépendamment des messages privés.

### Sécurité

- `.vercelignore` : la documentation et les outils du projet ne sont plus mis en ligne sur glhub.app.
- Ajout de directives empêchant l'indexation des pages privées par les moteurs de recherche.
- Conservation des vérifications d'accès côté serveur après la suppression de l'exigence de paiement.
- Amélioration de la gestion de la déconnexion et des abonnements Supabase Realtime.

### Supprimé

- Page Contact : lien vers le dépôt GitHub retiré.
- **Ancien système de discussion entre étudiants.** Cette fonctionnalité avait été retirée de l'interface dans la version 3.12.0. Elle ne fait plus partie des fonctionnalités actuelles.
- Les mécanismes de paiement ne sont plus requis dans le flux d'accès aux ressources concernées de l'archive L1 2025–2026.
- Les fonctionnalités de tarification par matière ne sont plus présentées comme des fonctionnalités actives.
- Les anciennes références au domaine Vercel comme adresse officielle sont remplacées par `www.glhub.app`.
- **Menu burger du téléphone** : remplacé par la barre d'onglets du bas. Le menu du centre n'apparaît plus qu'à partir de 768 px.
- Code du menu hamburger dans `theme.js` (devenu inutile avec la barre d'onglets du bas).
- « Mon profil » et « À propos » ne figurent plus dans la navigation de l'administration sur ordinateur.

### Corrigé

- Pied de page : l'année suit la date toute seule (`theme.js`), au lieu de rester à 2026.
- **Barre du bas sur téléphone** : elle garde une hauteur fixe pendant le défilement, dans Chrome sur Android (`safe-area-max-inset-bottom`) et dans Safari sur iPhone (marge fixe), côté étudiant et côté administration.
- **Accessibilité de l'avatar** (audit axe-core) : le nom accessible du bouton commence par les initiales visibles (« MB, menu du compte de … »), et la pastille de messages non lus est posée à côté du bouton avec un libellé lisible par les lecteurs d'écran (« 3 messages non lus »).
- **Contraste du badge « Ancienne promotion · Gratuit »** de la page d'accueil : le texte utilise maintenant `--color-text`, lisible en thème clair comme en thème sombre.
- **Dépassement horizontal de `admin-l2.html` sur téléphone** : le slogan du bandeau ne pouvait pas passer à la ligne (`white-space: nowrap`), ce qui élargissait la page de 14 px sur un écran de 390 px.
- Fiabilisation de la déconnexion.
- Amélioration de la gestion des canaux Realtime afin d'éviter les initialisations et abonnements incorrects.
- Amélioration de la mise à jour du badge de messages non lus.
- Corrections de navigation et de présentation liées à l'évolution du domaine et des pages publiques.

---

## [3.12.0] - 2026-11-30

### Ajouté

- **Gestion de plusieurs promotions et classes.** Le menu « Classes » distingue les espaces actifs et les archives pédagogiques.
- **Archive pédagogique L1 2025–2026.** Mise en place d'un espace dédié aux ressources de l'ancienne promotion.
- **Paiement en ligne avec SasPay.** Intégration du paiement pour l'accès à l'archive L1 2025–2026, avec des fonctions serveur dédiées à l'initialisation et à la vérification des paiements.
- **Tarification par matière.** L'achat porte sur une matière complète. Le premier cours de chaque matière est gratuit.
- **Gestion des tarifs par l'administrateur.** Ajout d'une interface permettant de modifier les prix et de consulter les paiements validés.
- **Espace L1 2026–2027.** Mise en place des outils nécessaires à la gestion des ressources de la promotion.
- **Notifications par classe.** Adaptation des notifications aux espaces pédagogiques, notamment pour les nouvelles ressources et les changements d'emploi du temps.
- **Notifications push et installation PWA.** Mise en place des abonnements aux notifications, de leur envoi côté serveur et de la possibilité d'installer GL HUB comme application sur les appareils compatibles.
- **Page de présentation de GL HUB.** Présentation de l'origine du projet, de son évolution et de ses perspectives.
- **Vision ISI HUB.** Présentation d'une éventuelle évolution vers un environnement numérique destiné à plusieurs filières de l'ISI Keur Massar. Cette évolution reste un objectif futur.
- **Améliorations de l'expérience utilisateur.** Refonte de la page d'accueil, harmonisation des menus et des pieds de page, ajout d'une page hors ligne et amélioration de la présentation des classes.
- **Optimisation des images.** Utilisation de bannières au format WebP et amélioration de leur chargement.
- Mise à jour de l'adresse e-mail de contact.

### Modifié

- **Suppression du système de quiz.** Les quiz ne sont plus utilisés pour débloquer les cours. L'ancien fonctionnement fondé sur un score minimal de 70 % appartient à l'historique du projet.
- Évolution du modèle de paiement : remplacement de l'ancien modèle par ressource ou module par une tarification par matière pour l'archive.
- Mise à jour du service worker en version 4.
- Exclusion de `gestion-classe.html` de la mise en cache.
- Modernisation de la navigation et adaptation des pages aux nouveaux espaces de classe.

### Supprimé

- **Ancienne discussion de classe L2.** Retrait de l'interface de discussion, de ses scripts, de ses styles et des liens de navigation associés.
- Retrait des anciennes notifications liées à cette discussion.
- Les notifications pédagogiques relatives aux ressources et à l'emploi du temps sont conservées.

### À savoir

Le retrait de l'ancienne discussion concerne son interface et ses fonctionnalités côté site. Il ne signifie pas que toutes les tables, tous les fichiers ou tous les services Supabase associés ont nécessairement été supprimés.

---

## [3.11.0] - 2026-10-19

### Modifié

- **Connexion uniquement avec Google.** Le bouton de connexion ne propose plus que « Continuer avec Google ».
- Suppression du formulaire d'inscription classique et de la saisie manuelle du mot de passe dans le parcours normal.
- Création automatique du compte lors de la première connexion Google.
- Construction de la fenêtre de connexion par `auth.js`, afin d'éviter l'affichage de l'ancien formulaire sur une page HTML qui n'aurait pas encore été actualisée.
- Ajout d'un conseil invitant les utilisateurs à ouvrir le site dans Chrome ou Safari lorsque Google refuse la connexion depuis le navigateur intégré d'une application.

### Supprimé

- Formulaire d'inscription classique.
- Connexion par e-mail et mot de passe dans le parcours normal.
- Fonctionnalité classique de mot de passe oublié.
- Génération automatique d'une adresse institutionnelle `prenom.nom@gl.com`.

### Ajouté

- Procédure de liaison d'un ancien compte à Google afin de conserver les informations et les droits associés au compte existant.

---

## [3.10.0] - 2026-10-19

### Modifié

- **Publication directe dans l'espace L2.** Le responsable de classe et l'administrateur peuvent publier les ressources de leur classe sans attendre une validation systématique.
- Le responsable peut consulter les ressources de sa classe, corriger une erreur et supprimer les ressources concernées.
- Les permissions empêchent un responsable d'agir dans une autre classe ou de modifier les informations qui ne relèvent pas de ses droits.

### Ajouté

- Migration `20261019_publication_directe_l2.sql` pour mettre à niveau les bases existantes.
- Mise à jour des règles de publication dans `20261013_espace_l2.sql`.

---

## [3.9.0] - 2026-10-18

### Modifié

- Refonte de la page d'accueil.
- Présentation des espaces L1 et L2.
- Amélioration de la navigation entre les classes et les matières.

### Ajouté

- `DOCUMENTATION.md` : histoire du projet, choix techniques, difficultés rencontrées et guide de création d'un projet similaire.
- Mise à jour du `README.md`.
- Création de `SECURITY.md` pour présenter les informations relatives à la sécurité du projet.

---

## [3.8.1] - 2026-10-18

### Corrigé

- Amélioration de la compatibilité des anciens appareils Apple avec les vocaux de l'ancienne discussion L2.
- Adaptation des formats audio lorsque le navigateur le permet.
- Préparation des éléments nécessaires à la lecture avant l'interaction utilisateur.
- Arrêt et libération des lecteurs audio lors de la suppression d'un message.

---

## [3.8.0] - 2026-10-17

### Ajouté

- **Menu « Classes ».** Remplacement des anciens liens directs par un menu centralisant l'accès aux espaces pédagogiques.
- **Emploi du temps L2.** Consultation par semaine, affichage du prochain cours et résumé des changements.
- Gestion des séances par les personnes autorisées : ajout, modification, annulation, rétablissement et suppression.
- Mise à jour des changements d'emploi du temps en temps réel.
- Outil `verifier-nav.py` pour vérifier la cohérence des barres de navigation.

### Modifié

- Harmonisation de la navigation entre les pages publiques et les pages d'administration.
- Amélioration de la qualité audio de l'ancien module de discussion.

### Corrigé

- Correction de problèmes d'affichage des onglets de l'espace L2.
- Correction d'erreurs JavaScript liées aux différences entre les anciennes pages HTML et les nouveaux scripts.

---

## [3.7.0] - 2026-10-16

### Ajouté

- **Ancienne discussion de classe L2.** Messages écrits et vocaux avec actualisation en temps réel.
- Fenêtre de conservation de sept jours pour les messages.
- Nettoyage planifié des anciens messages et de leurs fichiers audio.
- Protection contre le spam.
- Stockage privé des fichiers audio de cette ancienne fonctionnalité.

### Corrigé

- Mise à niveau des migrations SQL pour prendre en charge les bases déjà créées.
- Correction de problèmes de permissions liés à la suppression des fichiers du responsable.

### Historique

Cette discussion entre étudiants a été retirée de l'interface dans la version 3.12.0. Elle n'est pas disponible dans la version actuelle de GL HUB.

---

## [3.6.0] - 2026-10-14

### Ajouté

- **Premiers espaces de classe L1 et L2.**
- Espace L2 réservé aux membres de la classe.
- Demande d'accès à la classe avec vérification par l'administrateur.
- Rôles étudiant, responsable et administrateur.
- Interface responsable pour déposer des cours, TD, examens, liens et autres documents.
- Interface administrateur pour gérer les demandes, les membres, les matières et les ressources.
- Consultation des ressources avec recherche et filtres.
- Intégration de liens YouTube avec miniature et lecteur.
- Règles RLS, triggers et stockage privé pour les ressources L2.
- Edge Function `l2-resource-access`.

---

## [3.5.0] - 2026-09-22

### Ajouté

- Liaison d'un compte Google à un compte institutionnel existant depuis le profil.
- Réorganisation de la documentation du projet.

---

## [3.4.0] - 2026-09-22

### Ajouté

- Connexion avec Google en complément de l'authentification classique de l'époque.

---

## [3.3.1] - 2026-09-20

### Corrigé

- Rapprochement plus souple entre les chemins des fichiers déclarés dans les pages et ceux enregistrés en base.
- Téléchargement des fichiers Word et PowerPoint lorsque leur lecture directe dans le navigateur n'est pas prise en charge.

---

## [3.3.0] - 2026-09-19

### Sécurité

- Livraison des fichiers par l'Edge Function `resource-access`.
- Vérification des droits avant la fourniture du fichier.
- Abandon de la livraison par simple lien signé pour le flux concerné.

---

## [3.2.0] - 2026-09-19

### Modifié

- Les quiz concernent uniquement les cours dans le modèle de déblocage de cette version.
- Les TD, TP et le projet d'examen deviennent libres dans ce modèle historique.

### Ajouté

- Messages d'erreur détaillés pour faciliter le diagnostic des Edge Functions.

---

## [3.1.1] - 2026-09-19

### Corrigé

- Séparation de la barre de recherche et du formulaire d'authentification pour éviter les erreurs de remplissage automatique.
- Détection automatique du bucket de stockage.
- Correction du délai d'attente entre deux quiz pour un compte administrateur.

---

## [3.1.0] - 2026-09-19

### Ajouté

- Interface d'administration des quiz.
- Ajout, modification, désactivation et suppression des questions.
- Import de questions à partir d'un fichier JSON.
- Recherche publique des cours avec une vue dédiée sécurisée.

---

## [3.0.0] - 2026-09-19

### Modifié

- **Évolution du modèle d'accès :** remplacement du paiement à l'unité par ressource par un système de déblocage progressif à l'aide de quiz.
- Premier cours libre dans chaque matière.
- Déblocage des cours suivants après réussite d'un quiz avec un score minimal de 70 %.

### Ajouté

- Lecture en ligne et téléchargement des ressources.
- Historique personnel des ressources consultées et téléchargées.
- Organisation pédagogique des ressources par matière.

### Historique

Le système de quiz a ensuite été abandonné dans une version ultérieure.

---

## [2.1.0] - 2026-08-23 au 2026-09-03

### Ajouté

- Page Profil.
- Modification des informations personnelles.
- Historique des téléchargements.
- Suppression de compte.
- Mot de passe oublié.
- Barre de recherche des cours.
- Génération d'adresses institutionnelles `@gl.com`.
- Suivi de présence en temps réel.
- Liste des étudiants dans l'espace d'administration.
- Menu hamburger mobile.
- Identité visuelle unifiée.
- Favicon et améliorations SEO / Open Graph.

### Corrigé

- Plusieurs problèmes de sécurité liés aux règles RLS.
- Amélioration de l'affichage des noms.
- Corrections de chemins de fichiers et de doublons de comptes.

---

## [2.0.0] - 2026-08-22

### Ajouté

- Première version avec authentification Supabase.
- Inscription et connexion des utilisateurs.
- Premier système de paiement par ressource.
- Intégration PayDunya pour les paiements Wave et Orange Money.
- Livraison des fichiers par lien temporaire signé.
- Espace administrateur pour la gestion des paiements.

### Historique

Ce système de paiement appartient aux premières versions du projet et n'est plus le fonctionnement actuel.

---

## [1.2.0] - 2026-07-05

### Ajouté

- Thème clair et sombre.
- Variables CSS partagées.
- Bouton de changement de thème.
- Refonte de la page Contact.

---

## [1.1.0] - 2026-05-08

### Modifié

- Adoption du nom « GL HUB ».
- Changement du logo et de l'identité du projet.

### Ajouté

- Premières versions du README.
- Licence MIT.

---

## [1.0.0] - 2026-03-05

### Ajouté

- Première version du projet.
- Catalogue statique des cinq matières du premier semestre :
  - Algorithmique ;
  - Langage C ;
  - Base de Données ;
  - Systèmes d'Exploitation ;
  - Technologies Web.
- Réalisation dans le cadre d'un projet d'examen de Technologies Web.

---

[Unreleased]: https://github.com/mhdev-x/GL-HUB/compare
[3.12.0]: https://github.com/mhdev-x/GL-HUB
[3.11.0]: https://github.com/mhdev-x/GL-HUB
[3.10.0]: https://github.com/mhdev-x/GL-HUB
[3.9.0]: https://github.com/mhdev-x/GL-HUB
[3.8.1]: https://github.com/mhdev-x/GL-HUB
[3.8.0]: https://github.com/mhdev-x/GL-HUB
[3.7.0]: https://github.com/mhdev-x/GL-HUB
[3.6.0]: https://github.com/mhdev-x/GL-HUB
[3.5.0]: https://github.com/mhdev-x/GL-HUB
[3.4.0]: https://github.com/mhdev-x/GL-HUB
[3.3.1]: https://github.com/mhdev-x/GL-HUB
[3.3.0]: https://github.com/mhdev-x/GL-HUB
[3.2.0]: https://github.com/mhdev-x/GL-HUB
[3.1.1]: https://github.com/mhdev-x/GL-HUB
[3.1.0]: https://github.com/mhdev-x/GL-HUB
[3.0.0]: https://github.com/mhdev-x/GL-HUB
[2.1.0]: https://github.com/mhdev-x/GL-HUB
[2.0.0]: https://github.com/mhdev-x/GL-HUB
[1.2.0]: https://github.com/mhdev-x/GL-HUB
[1.1.0]: https://github.com/mhdev-x/GL-HUB
[1.0.0]: https://github.com/mhdev-x/GL-HUB

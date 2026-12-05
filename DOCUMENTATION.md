# Documentation du projet GL HUB

**Version du document : mise à jour au 5 décembre 2026**

Ce document raconte comment GL HUB est né, les étapes suivies, les difficultés rencontrées et les enseignements tirés de son développement.

Il s'adresse :

- aux camarades qui souhaitent comprendre ce qui se trouve derrière la plateforme ;
- aux personnes curieuses de découvrir comment construire un projet de ce type ;
- aux étudiants qui souhaitent créer une plateforme similaire pour leur classe ou leur établissement.

Les documents du projet se complètent :

| Document                     | Rôle                                                         |
| ---------------------------- | ------------------------------------------------------------ |
| [README.md](README.md)       | Présenter le projet, l'installer et l'administrer            |
| [CHANGELOG.md](CHANGELOG.md) | Retracer les évolutions du projet                            |
| [SECURITY.md](SECURITY.md)   | Présenter la politique de sécurité                           |
| **DOCUMENTATION.md**         | Raconter l'histoire, les choix techniques et les difficultés |

---

## Sommaire

1. [Pourquoi GL HUB existe](#pourquoi-gl-hub-existe)
2. [Comment le projet est né](#comment-le-projet-est-né)
3. [Les grandes étapes](#les-grandes-étapes)
4. [Comment GL HUB est construit](#comment-gl-hub-est-construit)
5. [Les espaces de classe](#les-espaces-de-classe)
6. [La messagerie actuelle](#la-messagerie-actuelle)
7. [Les difficultés rencontrées](#les-difficultés-rencontrées)
8. [Guide : créer un projet du même genre](#guide--créer-un-projet-du-même-genre)
9. [Pistes pour la suite](#pistes-pour-la-suite)
10. [Remerciements](#remerciements)
11. [Outils et services utilisés](#outils-et-services-utilisés)

---

## Pourquoi GL HUB existe

Dans une classe, les cours, les TD et les examens arrivent souvent de plusieurs côtés. Les professeurs transmettent des documents au responsable de classe, qui les partage ensuite avec les étudiants dans un groupe de discussion.

Le problème est simple : les documents se mélangent avec les conversations. Retrouver un TD plusieurs semaines après son envoi peut devenir difficile. Un fichier ancien peut aussi être perdu au milieu des messages.

J'ai donc voulu créer un endroit unique où :

- chaque ressource est rangée par matière et par catégorie ;
- les étudiants peuvent retrouver facilement les documents ;
- les espaces sont organisés selon les classes et les promotions ;
- l'accès est possible depuis un navigateur, sur téléphone comme sur ordinateur ;
- l'emploi du temps est disponible au même endroit que les ressources ;
- les utilisateurs peuvent recevoir des notifications relatives à leur classe.

L'objectif n'était pas simplement de créer un site web, mais de construire un outil réellement utile dans le quotidien des étudiants.

---

## Comment le projet est né

### Un projet d'examen

GL HUB est né le **5 mars 2026**, dans le cadre d'un projet d'examen de la matière Technologies Web.

La première version était un catalogue statique présentant cinq matières du premier semestre :

- Algorithmique ;
- Langage C ;
- Base de Données ;
- Systèmes d'Exploitation ;
- Technologies Web.

Le site était écrit en HTML, CSS et JavaScript. Il ne possédait pas encore de comptes utilisateurs, de base de données dynamique ni d'espace d'administration.

Je l'ai présenté à mes camarades lors de l'examen pratique du premier semestre. Cette première réalisation a constitué le point de départ d'une ambition plus grande.

### De catalogue à plateforme

Entre mars et décembre 2026, le projet a connu plusieurs transformations importantes.

1. **Une identité :** le projet est devenu GL HUB, avec son nom, son logo et une identité visuelle.
2. **Des comptes utilisateurs :** Supabase a permis d'introduire l'authentification et la gestion des données.
3. **Une évolution des accès :** le projet a expérimenté plusieurs modèles d'accès aux ressources, notamment le paiement à la ressource, les quiz et le paiement par matière pour l'archive. Ces mécanismes ont ensuite évolué ; le fonctionnement actuel ne nécessite plus de paiement pour consulter les ressources concernées.
4. **Une sécurité renforcée :** les fichiers privés sont servis après vérification des droits côté serveur.
5. **Plusieurs espaces pédagogiques :** le projet distingue les archives des espaces actifs L1 et L2.
6. **Une authentification simplifiée :** la connexion actuelle repose sur Google.
7. **Des fonctionnalités supplémentaires :** emploi du temps, notifications, messagerie privée avec l'administrateur et installation comme application PWA.
8. **Un domaine personnalisé :** le domaine `glhub.app` a été acheté pour donner au projet une adresse officielle.
9. **Une vision plus large :** le projet a fait émerger une réflexion autour d'ISI HUB, une éventuelle plateforme destinée à plusieurs filières de l'ISI Keur Massar.

---

## Les grandes étapes

Le détail chronologique est disponible dans [CHANGELOG.md](CHANGELOG.md).

| Étape          | Évolution                                                                                                              |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Mars 2026      | Première version : catalogue statique de cinq matières                                                                 |
| Mai 2026       | Adoption du nom GL HUB, création du logo et du dépôt structuré                                                         |
| Juillet 2026   | Ajout des thèmes clair et sombre                                                                                       |
| Août 2026      | Introduction de Supabase, des comptes et de l'administration                                                           |
| Septembre 2026 | Évolution des modèles d'accès, des ressources et de la sécurité                                                        |
| Octobre 2026   | Développement des espaces L1 et L2, emploi du temps et gestion des classes                                             |
| Novembre 2026  | Amélioration de la plateforme, PWA, notifications et domaine personnalisé                                              |
| Décembre 2026  | Messagerie privée administrateur-utilisateurs, corrections de l'authentification et évolution des accès aux ressources |

---

## Comment GL HUB est construit

### La pile technique

| Rôle                    | Technologie             | Utilisation                                |
| ----------------------- | ----------------------- | ------------------------------------------ |
| Interface               | HTML, CSS, JavaScript   | Pages, styles et interactions              |
| Base de données         | PostgreSQL              | Stockage relationnel des données           |
| Backend managé          | Supabase                | Services de données et d'authentification  |
| Authentification        | Supabase Auth + Google  | Gestion des sessions                       |
| Fichiers                | Supabase Storage        | Stockage des ressources                    |
| Temps réel              | Supabase Realtime       | Synchronisation des changements            |
| Logique serveur         | Supabase Edge Functions | Vérifications et opérations protégées      |
| Hébergement             | Vercel                  | Mise en ligne du site                      |
| Gestion du code         | Git et GitHub           | Historique et collaboration                |
| Application installable | PWA                     | Installation sur les appareils compatibles |

### Pourquoi HTML, CSS et JavaScript sans framework ?

Le choix de ne pas utiliser de framework front-end était volontaire.

Ces trois technologies constituaient une base que je connaissais déjà. Elles permettaient de comprendre directement le fonctionnement des pages et de construire progressivement les fonctionnalités sans ajouter de complexité inutile.

Ce choix demande cependant de bien organiser les fichiers, les scripts, les styles et les composants répétés.

### Le rôle de Supabase

Supabase a joué un rôle déterminant dans l'évolution du projet.

Il permet de regrouper plusieurs services :

- PostgreSQL pour les données ;
- Auth pour l'authentification ;
- Storage pour les fichiers ;
- Realtime pour les changements en direct ;
- Edge Functions pour les opérations qui nécessitent une vérification côté serveur.

Cette approche m'a évité de devoir construire et maintenir seul un serveur backend complet.

### Le domaine officiel

Le projet est désormais accessible à l'adresse :

[**https://www.glhub.app**](https://www.glhub.app)

Le domaine `glhub.app` a été acheté pour le projet. Il remplace l'ancienne adresse Vercel comme adresse officielle à communiquer.

Le déploiement reste hébergé sur Vercel, avec le dépôt GitHub comme source du code.

### Les principes techniques

1. **La sécurité doit être appliquée côté serveur.** Cacher un bouton dans l'interface ne suffit pas à empêcher un utilisateur d'appeler directement une API.
2. **Le navigateur n'est pas une source de vérité.** Les rôles, les auteurs et les droits doivent être vérifiés par les mécanismes de sécurité du backend.
3. **Un fichier privé doit rester privé.** Le stockage et la livraison des fichiers doivent être protégés par des contrôles d'accès.
4. **Les contenus utilisateurs doivent être traités comme du texte.** L'utilisation de `textContent` plutôt que l'insertion non contrôlée de HTML réduit les risques d'injection.
5. **Les migrations doivent être réfléchies.** Modifier une base déjà créée nécessite de prévoir le passage de l'ancien schéma au nouveau.
6. **Les évolutions doivent être documentées.** Le journal des versions permet de comprendre ce qui a changé et pourquoi.

---

## Les espaces de classe

GL HUB distingue trois espaces pédagogiques.

| Espace                    | Période   | Fonction                                                            |
| ------------------------- | --------- | ------------------------------------------------------------------- |
| Archive L1 Génie Logiciel | 2025–2026 | Conservation et consultation des ressources de l'ancienne promotion |
| L1 Génie Logiciel         | 2026–2027 | Espace actif de la promotion                                        |
| L2 Génie Logiciel         | 2026–2027 | Espace actif de la promotion                                        |

### Des fonctionnalités communes pour L1 et L2

Les espaces actifs L1 et L2 disposent des mêmes fonctionnalités générales :

- consultation et gestion des ressources pédagogiques ;
- organisation par matière et catégorie ;
- emploi du temps ;
- notifications relatives aux ressources et à l'emploi du temps ;
- gestion des membres et des accès ;
- rôles et permissions ;
- messagerie privée avec l'administrateur.

Les données restent séparées par classe. Chaque espace possède ses propres membres, ressources, paramètres et règles d'accès.

Les modalités d'accès à une classe peuvent être différentes selon la promotion. Il ne faut donc pas supposer que la procédure d'accès d'une classe est automatiquement celle de l'autre.

### L'archive L1 2025–2026

L'archive conserve les ressources des cinq matières du premier semestre :

- Algorithmique ;
- Langage C ;
- Base de Données ;
- Systèmes d'Exploitation ;
- Technologies Web.

Son fonctionnement est distinct des espaces actifs. Les ressources concernées sont accessibles aux utilisateurs authentifiés, sans paiement requis. Les contrôles d'accès restent appliqués côté serveur.

### Gestion des ressources

Les personnes autorisées peuvent gérer les ressources de leur classe.

Les catégories permettent de distinguer les cours, les TD, les examens, les liens et les autres documents.

Les règles d'accès sont définies par les permissions et les mécanismes de sécurité de la base de données, et non par la seule présence ou absence d'un bouton dans l'interface.

### Emploi du temps

L'emploi du temps permet de consulter les séances de la classe et de suivre les changements.

Les séances peuvent notamment être modifiées ou annulées par les personnes autorisées. Les étudiants peuvent voir les changements sans devoir rechercher une nouvelle version dans un groupe de discussion.

### Notifications

Les notifications servent à signaler les événements utiles dans les espaces de classe, notamment :

- l'ajout de nouvelles ressources ;
- les changements de l'emploi du temps.

Les notifications push sont disponibles sur les appareils et navigateurs compatibles, sous réserve des autorisations nécessaires.

---

## La messagerie actuelle

La messagerie disponible dans GL HUB est une **messagerie privée entre l'administrateur et les utilisateurs**.

L'utilisateur peut contacter l'administration depuis son profil. L'administrateur dispose d'une interface dédiée pour consulter et traiter les messages.

La messagerie s'appuie notamment sur :

- une table de stockage des messages ;
- une fonction permettant de compter les messages non lus ;
- Supabase Realtime pour signaler les nouveaux messages ;
- un indicateur de messages non lus dans l'interface.

Cette fonctionnalité ne permet pas aux étudiants de s'envoyer des messages entre eux.

### À propos de l'ancienne discussion de classe

Une ancienne version de l'espace L2 proposait une discussion entre étudiants, avec des messages écrits et vocaux. Cette fonctionnalité a été retirée.

Les difficultés techniques rencontrées pendant son développement sont conservées dans cette documentation comme retour d'expérience, mais cette ancienne discussion ne fait plus partie des fonctionnalités actuelles de GL HUB.

---

## Les difficultés rencontrées

Cette partie présente plusieurs problèmes rencontrés pendant le développement, les solutions adoptées et les leçons apprises.

### 1. Faire évoluer le modèle d'accès aux ressources

- **Problème :** le premier modèle reposait sur un paiement par ressource. D'autres systèmes ont ensuite été expérimentés, notamment le déblocage par quiz et le paiement par matière avec SasPay pour l'archive L1.
- **Évolution :** ces mécanismes ont été abandonnés dans le fonctionnement actuel des ressources concernées. L'accès est désormais réservé aux utilisateurs authentifiés, sans paiement requis.
- **Leçon :** un modèle d'accès doit pouvoir évoluer sans conserver dans l'interface des fonctionnalités devenues inutiles.

### 2. Des fichiers privés qui pouvaient être partagés

- **Problème :** un lien signé donne accès à un fichier à toute personne qui le possède pendant sa durée de validité.
- **Solution :** une fonction serveur vérifie les droits avant de fournir le fichier lui-même.
- **Leçon :** un lien secret n'est pas une protection suffisante lorsque les droits doivent être vérifiés à chaque accès.

### 3. Des chemins de fichiers qui ne correspondaient plus

- **Problème :** certains fichiers déclarés dans les pages ne correspondaient pas exactement aux chemins enregistrés en base.
- **Solution :** améliorer le rapprochement des chemins et corriger les données concernées par migration.
- **Leçon :** éviter de recopier manuellement une même information à plusieurs endroits. La base doit rester la source de vérité.

### 4. Des fichiers Word et PowerPoint qui ne s'ouvraient pas

- **Problème :** le navigateur ne sait pas afficher directement tous les formats de documents.
- **Solution :** proposer le téléchargement pour les formats qui ne peuvent pas être lus correctement dans le navigateur.
- **Leçon :** prévoir une solution de repli adaptée aux limites du navigateur.

### 5. Des comptes en double avec Google

- **Problème :** l'ajout de Google à un ancien système de connexion pouvait créer un deuxième compte pour un même utilisateur.
- **Solution :** une procédure de liaison a été prévue pour associer un ancien compte à Google.
- **Leçon :** toute évolution de l'authentification doit prévoir la migration des comptes existants.

### 6. Un champ de recherche pris pour un champ e-mail

- **Problème :** certains navigateurs remplissaient automatiquement la barre de recherche avec une adresse e-mail.
- **Solution :** mieux séparer les champs de recherche et d'authentification.
- **Leçon :** les comportements de remplissage automatique des navigateurs doivent être pris en compte.

### 7. Des règles de sécurité à resserrer

- **Problème :** au fil des versions, certaines règles RLS et certains traitements des données affichées ont dû être corrigés.
- **Solution :** renforcer les règles de la base et tester les droits par rôle.
- **Leçon :** la sécurité doit être vérifiée régulièrement, y compris en essayant volontairement de contourner les contrôles.

### 8. Une migration SQL qui ne mettait pas à jour une table existante

- **Problème :** `CREATE TABLE IF NOT EXISTS` ne modifie pas une table déjà créée.
- **Cause :** la commande évite de recréer une table existante, mais ne lui ajoute pas les colonnes manquantes.
- **Solution :** prévoir des migrations avec `ALTER TABLE`, `ADD COLUMN IF NOT EXISTS` et les opérations de mise à niveau nécessaires.
- **Leçon :** un script de migration doit prendre en compte les bases qui ont déjà exécuté une ancienne version.

Exemple pédagogique :

```sql
CREATE TABLE IF NOT EXISTS demandes (
    id UUID PRIMARY KEY,
    nom_affiche TEXT
);

ALTER TABLE demandes
ADD COLUMN IF NOT EXISTS nom_affiche TEXT;
```

### 9. Supprimer une ligne ne supprime pas le fichier

- **Problème :** supprimer une ligne dans PostgreSQL ne supprime pas automatiquement le fichier stocké dans Supabase Storage.
- **Solution :** gérer explicitement la suppression dans le stockage et dans la base.
- **Leçon :** lorsqu'une donnée existe dans plusieurs services, il faut coordonner sa suppression.

### 10. Un droit de suppression qui dépend aussi de la lecture

- **Problème :** une suppression peut sembler ne rien faire si les règles RLS ou Storage ne permettent pas à l'utilisateur de retrouver la ligne concernée.
- **Solution :** vérifier les règles de lecture et de suppression pour chaque rôle.
- **Leçon :** tester séparément les opérations de lecture, création, modification et suppression.

### 11. Les limites des navigateurs pour les fichiers audio

L'ancienne discussion de classe a permis d'identifier plusieurs différences entre navigateurs.

- **Problème :** certains enregistrements audio réalisés sur un ordinateur ne pouvaient pas être lus sur d'anciens appareils Apple.
- **Causes :** les formats audio pris en charge variaient selon le navigateur. Safari imposait aussi des contraintes sur le lancement de la lecture audio après une attente réseau.
- **Solutions expérimentées :** choisir un format compatible lorsque cela était possible, préparer les éléments nécessaires avant l'interaction et afficher un message explicite en cas de format non pris en charge.
- **Leçon :** tester sur des appareils réels, notamment les plus anciens.

Ces travaux concernent l'ancien module de discussion retiré du site.

### 12. Un élément supprimé qui continuait d'exister en mémoire

- **Problème :** dans l'ancien module audio, supprimer un message de l'interface ne coupait pas nécessairement le lecteur audio déjà actif.
- **Solution :** arrêter et libérer explicitement les ressources audio lors de la suppression ou du remplacement d'un élément.
- **Leçon :** retirer un élément de l'écran ne signifie pas que toutes ses ressources sont libérées.

Cette difficulté est également liée à l'ancien module de discussion.

### 13. Une barre de navigation recopiée dans plusieurs pages

- **Problème :** les menus présents dans de nombreuses pages pouvaient diverger au fil des modifications.
- **Solution :** utiliser une barre de référence et un script de vérification, notamment `verifier-nav.py`.
- **Leçon :** éviter la duplication ou vérifier automatiquement les éléments répétés.

### 14. Une règle CSS trop générale

- **Problème :** une règle globale appliquée à la balise `nav` affectait également des onglets qui ne devaient pas avoir le même comportement.
- **Solution :** utiliser des sélecteurs plus précis et des classes adaptées.
- **Leçon :** préférer des règles CSS ciblées aux règles globales trop larges.

### 15. Un script et une page qui ne correspondaient plus

- **Problème :** un script JavaScript pouvait chercher un élément HTML absent d'une ancienne version de la page.
- **Solution :** vérifier la présence des éléments avant de les manipuler et déployer ensemble les fichiers dépendants.
- **Leçon :** HTML, CSS et JavaScript doivent évoluer de façon cohérente.

### 16. Tester sans framework de test dédié

- **Problème :** vérifier toutes les pages et les règles de sécurité sans disposer d'un framework de test complet.
- **Solution :** utiliser des tests ciblés, des vérifications dans le navigateur et des tests des permissions sur PostgreSQL.
- **Leçon :** les tests doivent couvrir aussi les actions qui doivent être refusées, et pas seulement les parcours normaux.

### 17. Un seul passage obligatoire dans le processus de publication

- **Problème :** un processus où une seule personne devait valider chaque ressource pouvait bloquer la publication en cas d'indisponibilité.
- **Solution :** faire évoluer les permissions pour permettre aux responsables autorisés et à l'administrateur de publier directement dans leur classe.
- **Leçon :** déléguer les responsabilités sans supprimer les contrôles de sécurité.

### 18. Simplifier la connexion sans perdre les anciens comptes

- **Problème :** passer d'un formulaire e-mail/mot de passe à une connexion Google uniquement pouvait empêcher les anciens utilisateurs de retrouver leur compte.
- **Solution :** prévoir une procédure de liaison entre l'ancien compte et le compte Google.
- **Leçon :** préparer les migrations d'identité avant de retirer une méthode de connexion.

### 19. Fiabiliser les sessions et les événements temps réel

- **Problème :** les déconnexions et les canaux Realtime peuvent produire des comportements inattendus si les abonnements ne sont pas correctement gérés.
- **Travail réalisé :** améliorer la déconnexion, la gestion des canaux Realtime, les initialisations et les indicateurs de messages non lus.
- **Leçon :** gérer explicitement le cycle de vie des abonnements et éviter les initialisations multiples.

### 20. Gérer les accès sans paiement obligatoire

- **Problème :** les anciens contrôles d'accès aux ressources pouvaient encore dépendre de mécanismes de paiement qui n'étaient plus adaptés au fonctionnement souhaité.
- **Solution :** retirer l'exigence de paiement du flux d'accès concerné, tout en conservant les contrôles d'authentification et de sécurité côté serveur.
- **Leçon :** supprimer une condition fonctionnelle ne signifie pas supprimer les contrôles de sécurité.

---

## Guide : créer un projet du même genre

Voici une démarche que je suivrais pour construire une plateforme similaire en repartant de zéro.

### Étape 1 : partir d'un problème réel

Commencer par identifier un besoin précis : par exemple, les cours et TD sont difficiles à retrouver dans les groupes de discussion.

Ne pas commencer par une plateforme trop ambitieuse. Une première version peut être un simple catalogue statique.

### Étape 2 : choisir une pile simple

HTML, CSS et JavaScript peuvent suffire pour l'interface. Un service comme Supabase peut ensuite apporter une base de données, l'authentification, le stockage et des fonctions serveur.

Il n'est pas obligatoire de commencer avec un framework.

### Étape 3 : concevoir les données

Avant de coder, identifier les principales entités :

- classes ;
- membres ;
- matières ;
- ressources ;
- rôles ;
- demandes d'accès ;
- séances de l'emploi du temps ;
- notifications ;
- messages privés.

Les tables et leurs relations doivent être conçues selon les besoins réels du projet.

### Étape 4 : définir les règles de sécurité

Activer RLS sur les tables concernées et définir les permissions de chaque rôle.

Exemple pédagogique à adapter à sa propre base :

```sql
ALTER TABLE public.depots ENABLE ROW LEVEL SECURITY;

CREATE POLICY depots_select
ON public.depots
FOR SELECT
TO authenticated
USING (
    public.est_admin()
    OR depose_par = auth.uid()
    OR (
        statut = 'publie'
        AND public.est_membre(classe_id)
    )
);
```

Les noms des fonctions et colonnes sont illustratifs : ils doivent correspondre au schéma réel.

### Étape 5 : intégrer l'authentification

Utiliser le service d'authentification plutôt que de gérer soi-même les mots de passe.

Prévoir dès le début les conséquences d'un changement de méthode de connexion et la migration des comptes existants.

### Étape 6 : protéger les fichiers

Utiliser des buckets privés et vérifier les droits côté serveur avant de fournir un fichier.

Ne jamais exposer une clé secrète dans le code du navigateur.

### Étape 7 : construire une interface cohérente

- Utiliser des styles partagés.
- Prévoir les thèmes clair et sombre.
- Concevoir une navigation cohérente.
- Adapter les pages aux téléphones.
- Prévoir des messages d'erreur compréhensibles.
- Respecter les besoins d'accessibilité.

### Étape 8 : ajouter le temps réel si nécessaire

Le temps réel est utile pour les changements d'emploi du temps, les notifications ou les messages privés.

Prévoir un mécanisme de secours lorsque la connexion temps réel est interrompue.

### Étape 9 : tester les cas normaux et les refus

Tester chaque rôle, chaque permission, les appareils mobiles, les navigateurs et les cas d'erreur.

Il faut vérifier aussi qu'un étudiant ne peut pas effectuer une opération réservée à un responsable ou à un administrateur.

### Étape 10 : déployer et documenter

Utiliser Git pour conserver l'historique, rédiger des messages de commit explicites et maintenir les fichiers README, DOCUMENTATION et CHANGELOG.

La documentation ne doit pas attendre la fin du projet : elle doit évoluer avec lui.

### Checklist avant ouverture

- [x] Les tables concernées ont RLS activé.
- [x] Les permissions ont été testées pour chaque rôle.
- [x] Aucune clé `service_role` n'est présente dans le code navigateur.
- [x] Les fichiers privés ne sont pas publiquement accessibles.
- [x] Les contenus utilisateurs sont affichés comme du texte.
- [x] Les migrations SQL tiennent compte des anciennes structures.
- [x] Les pages ont été testées sur ordinateur et téléphone.
- [x] Les erreurs sont compréhensibles.
- [x] Les opérations sensibles sont contrôlées côté serveur.
- [x] La documentation explique l'installation et l'administration.

---

## Pistes pour la suite

Ces pistes sont des idées et non des engagements de développement :

- export de l'emploi du temps vers un agenda ;
- statistiques anonymisées sur l'utilisation des ressources ;
- ajout de nouvelles classes et filières ;
- amélioration des outils de contribution pédagogique ;
- exploration d'ISI HUB comme environnement numérique pouvant accueillir plusieurs filières de l'ISI Keur Massar.

ISI HUB reste une perspective. GL HUB n'est pas une plateforme officiellement adoptée par l'établissement.

---

## Remerciements

Ce projet n'aurait pas pris la même forme sans **Mouhamed Diop** et **Mory Ndour**.

Ce sont eux, mes camarades, qui m'ont parlé de Supabase. Cette découverte a été décisive : elle m'a permis de gérer au même endroit la base de données, l'authentification, le stockage et plusieurs opérations côté serveur, sans devoir construire et maintenir moi-même toute l'infrastructure backend.

Merci à vous deux pour votre inspiration et votre générosité dans le partage de vos connaissances. Baarakallahou fiikoum.

Merci également à mes camarades de classe qui ont découvert GL HUB lors de l'examen pratique et qui contribuent à son amélioration par leurs retours.

Enfin, à toute personne qui souhaite créer son propre projet : commencez petit, apprenez progressivement et n'ayez pas peur de faire évoluer votre travail.

---

## Outils et services utilisés

| Outil                                       | Utilisation                                                             |
| ------------------------------------------- | ----------------------------------------------------------------------- |
| [Supabase](https://supabase.com)            | PostgreSQL, authentification, stockage, fonctions serveur et temps réel |
| [Vercel](https://vercel.com)                | Hébergement et déploiement                                              |
| [GitHub](https://github.com/mhdev-x/GL-HUB) | Code source et historique                                               |
| [Font Awesome](https://fontawesome.com)     | Icônes                                                                  |
| [YouTube](https://www.youtube.com)          | Vidéos intégrées                                                        |

---

**Auteur : Mohamed BATHILY**
Étudiant en Génie Logiciel
GitHub : [@mhdev-x](https://github.com/mhdev-x)

Projet distribué sous licence **MIT**. Voir [LICENSE](LICENSE).

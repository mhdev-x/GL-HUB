# GL HUB

![GL HUB Logo](MEDIAS/LOGO-GL-HUB.png)

**GL HUB** est une plateforme pédagogique créée par un étudiant en Génie Logiciel pour centraliser les ressources, les espaces de classe et les outils utiles aux étudiants.

Le projet propose notamment :

- **L1 Génie Logiciel 2025-2026** : une archive pédagogique dont les ressources sont accessibles selon un système de paiement par matière.
- **L1 Génie Logiciel 2026-2027** : un espace de classe organisé autour des ressources pédagogiques.
- **L2 Génie Logiciel 2026-2027** : un espace privé avec ressources de classe, emploi du temps et notifications.

[![Website](https://img.shields.io/badge/Website-Live-success)](https://glhub.vercel.app)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Version actuelle : 3.12.0** (voir le [journal des versions](CHANGELOG.md)). Pour comprendre comment le projet est né, les difficultés rencontrées et les choix techniques, consulte la [documentation du projet](DOCUMENTATION.md).
---

## Table des matières

- [À propos](#à-propos)
- [Les classes et les ressources](#les-classes-et-les-ressources)
- [Fonctionnalités](#fonctionnalités)
- [L1 : matières couvertes](#l1--matières-couvertes)
- [L2 : l'espace de la classe](#l2--lespace-de-la-classe)
- [Architecture technique](#architecture-technique)
- [Structure du projet](#structure-du-projet)
- [Installer ou reprendre le projet](#installer-ou-reprendre-le-projet)
- [Activer la connexion avec Google](#activer-la-connexion-avec-google)
- [Gérer l'espace L2 (administrateur et responsable)](#gérer-lespace-l2-administrateur-et-responsable)
- [Vérifier la barre de navigation](#vérifier-la-barre-de-navigation)
- [Documentation et journal des versions](#documentation-et-journal-des-versions)
- [Contribution](#contribution)
- [Remerciements](#remerciements)
- [Auteur](#auteur)
- [Licence](#licence)

## À propos

Face à la dispersion des supports de cours et au manque de centralisation des ressources pédagogiques, GL HUB réunit au même endroit les cours, les TD, les examens et l'emploi du temps.

**Objectifs**
- Faciliter l'accès aux cours magistraux, TD, examens et projets académiques
- Favoriser l'autonomie et la progression des étudiants
- Devenir une référence durable pour la communauté étudiante
- Encourager le partage, la collaboration et l'excellence

---

## Les classes et les ressources

Le menu **Classes** permet d'accéder aux espaces pédagogiques disponibles.

| Espace | Public | Fonctionnement |
|---|---|---|
| **Archive L1 2025-2026** | Anciens étudiants et visiteurs | Catalogue consultable ; déblocage des ressources par matière avec paiement SasPay, selon le tarif défini |
| **L1 Génie Logiciel 2026-2027** | Membres de la classe | Espace de classe et ressources pédagogiques |
| **L2 Génie Logiciel 2026-2027** | Membres de la classe | Espace privé avec ressources, emploi du temps et notifications |

Les règles d'accès et les fonctionnalités peuvent différer selon l'espace. Le fonctionnement de l'archive L1 ne doit donc pas être confondu avec celui des classes actives.

## Fonctionnalités

**Fonctionnalités communes**
- **Connexion avec Google** : création automatique du compte lors de la première connexion.
- **Interface responsive**, adaptée aux téléphones, tablettes et ordinateurs.
- **Thème clair et sombre**.
- **Espace administrateur** pour gérer les utilisateurs, les paiements et les espaces de classe.
- **Application web progressive (PWA)** : installation possible sur les appareils compatibles et détection des nouvelles versions.
- **Notifications** : notifications dans l'espace L2 et prise en charge des notifications push sur les appareils compatibles.

**Archive L1 2025-2026**
- Catalogue de matières et de ressources pédagogiques.
- **Paiement SasPay par matière** : l'achat débloque les cours, TD et examens de la matière concernée.
- **Premier cours gratuit** dans chaque matière.
- Une matière dont le tarif est fixé à **0 FCFA** est libre d'accès.
- Les paiements déjà validés ne sont pas modifiés lorsqu'un administrateur change le tarif.

**Classes actives**
- Accès réservé aux membres autorisés de chaque classe.
- Ressources pédagogiques organisées par matière et catégorie.
- Pour la L2, dépôt et publication directe des ressources par le responsable ou l'administrateur.
- Emploi du temps modifiable par les personnes autorisées, avec changements visibles en temps réel.
- Notifications relatives à la vie de la classe.

**Sécurité et accès aux ressources**
- Vérification des droits côté serveur et dans la base de données.
- Stockage privé des ressources concernées.
- Contrôle des accès selon le compte et l'espace pédagogique.



## L1 : matières couvertes

| Matière | Description | Lien |
|---|---|---|
| **Algorithmique** | Notions préliminaires, structures conditionnelles et itératives, types composés, chaînes, tableaux, programmation modulaire | [Accéder →](algo.html) |
| **Langage C** | Généralités, structures conditionnelles et itératives, types composés, chaînes, tableaux, programmation modulaire | [Accéder →](langageC.html) |
| **Base de Données** | Merise et MCD, modèle entité-association, SGBD, introduction au SQL | [Accéder →](basedeDonnees.html) |
| **Systèmes d'Exploitation** | Windows : dossiers et fichiers, utilisateurs locaux, restauration et tâches planifiées, batch, variables d'environnement | [Accéder →](systemedExploitation.html) |
| **Technologies Web** | HTML (listes, médias, liens, formulaires), CSS, JavaScript (DOM, Web Storage) | [Accéder →](technologieWeb.html) |

---

## L2 : l'espace de la classe

### Comment y entrer

1. **Connecte-toi avec Google** (ton compte est créé automatiquement à la première connexion).
2. Menu **Classes** → **L2 Génie Logiciel** → **Demander l'accès**.
3. Saisis le **numéro WhatsApp** que tu utilises dans le groupe de la classe. L'administrateur le compare avec le groupe pour vérifier que tu fais bien partie de la classe, puis accepte la demande. Le numéro n'est visible que par l'administrateur.
4. Une fois accepté, tu accèdes à l'espace, qui contient deux onglets : **Ressources** et **Emploi du temps**.

L'administrateur entre directement, sans formulaire ni numéro.

### Les trois rôles

| Rôle | Peut faire |
|---|---|
| **Étudiant** | Consulter les ressources publiées et voir l'emploi du temps |
| **Responsable de classe** | Tout ce que fait l'étudiant, plus : **publier directement** des ressources et corriger ou supprimer celles de sa classe, modifier l'emploi du temps |
| **Administrateur** | Tout ce que fait le responsable, plus : valider les demandes d'accès, gérer les matières et les membres, nommer le responsable |

### Les fonctionnalités de l'espace

**Ressources**
- Classées par matière et par catégorie (cours, TD, examens, liens, autres), avec une recherche qui ignore les accents.
- Les PDF, images et fichiers texte s'ouvrent dans le navigateur (bouton **Lire**) ; les autres formats se téléchargent.
- Les liens YouTube affichent leur miniature, et la vidéo se lit dans une fenêtre sur le site.
- Les nouveautés portent la mention « Nouveau » pendant 7 jours.

**Emploi du temps**
- Vue par semaine, du lundi au samedi (le dimanche s'il y a une séance), avec la journée du jour en évidence et le prochain cours.
- Le responsable et l'administrateur ajoutent, modifient, annulent ou rétablissent une séance, ou copient la semaine précédente. Un changement d'horaire, de salle ou d'enseignant marque automatiquement la séance **Modifié**, une annulation la marque **Annulé**, avec une note facultative pour la classe.
- Les changements apparaissent en direct chez tous les membres.


---

## Architecture technique

- **Front-end :** HTML, CSS et JavaScript sans framework.
- **Nom de domaine :** `glhub.app` — domaine personnalisé acheté pour le projet ; [www.glhub.app](https://www.glhub.app).
- **Hébergement et déploiement :** Vercel.
- **Back-end :** Supabase pour l'authentification, PostgreSQL, les règles RLS, le stockage, les fonctions serveur et le temps réel.
- **PWA :** manifeste, service worker, installation et détection des mises à jour.
- **Notifications :** notifications de l'espace L2 et prise en charge des notifications push.

### Principaux éléments fonctionnels

| Élément | Rôle |
|---|---|
| `matieres` | Matières pédagogiques et tarifs de l'archive |
| `ressources` | Ressources pédagogiques de l'archive |
| `profils` et `admins` | Profils et comptes administrateurs |
| `paiements` | Historique des paiements SasPay |
| `classes` et `membres_classe` | Classes et membres autorisés |
| `demandes_acces` | Demandes d'accès aux espaces de classe |
| `matieres_classe` et `depots` | Matières et ressources des classes |
| `seances_l2` | Emploi du temps L2 |
| `notifications_l2` | Notifications de l'espace L2 |

Cette liste est indicative et ne remplace pas le schéma complet de la base de données.

### Fonctions serveur

| Fonction | Rôle |
|---|---|
| `resource-access` | Contrôle l'accès aux ressources de l'archive L1 |
| `l2-resource-access` | Contrôle l'accès aux ressources L2 |
| `saspay-paiement` | Gestion des paiements SasPay |
| `verifier-paiement` | Vérification des paiements |
| `supprimer-mon-compte` | Suppression d'un compte |
| `reinitialiser-mot-de-passe-etudiant` | Réinitialisation du mot de passe |

Le traitement du webhook SasPay est également assuré côté serveur.

### Sécurité

- Les ressources protégées sont stockées dans des buckets privés.
- Les droits d'accès sont vérifiés côté serveur et par les règles RLS.
- Les clés secrètes ne doivent jamais être exposées dans le JavaScript public.
- Les notifications sont contrôlées selon les droits des utilisateurs.
- Les textes saisis sont affichés avec des méthodes adaptées, notamment `textContent`.

Voir également [SECURITY.md](SECURITY.md).

---

## Structure du projet

Le dépôt contient les pages HTML, les feuilles de style, les scripts JavaScript, les médias et les documents du projet.

```text
GL-HUB/
├── index.html, apropos.html, contact.html
├── profil.html, connexion-ancien-compte.html
├── algo.html, langageC.html, basedeDonnees.html
├── systemedExploitation.html, technologieWeb.html
├── acces-l2.html, espace-l2.html
├── emploi-du-temps-l2.html
├── responsable-l2.html, gestion-classe.html
├── admin.html, admin-l2.html, admin-tarifs.html
├── supabaseClient.js, auth.js, acces.js
├── acces-l2.js, l2-outils.js, espace-l2.js
├── admin.js, admin-l2.js, admin-tarifs.js
├── notifications.js, notifications-l2.js
├── pwa.js, ajouter-pwa.js
├── manifest.json, sw.js, offline.html
├── STYLES/
├── MEDIAS/
├── vercel.json, verifier-nav.py
├── README.md, DOCUMENTATION.md, CHANGELOG.md
├── SECURITY.md, LICENSE
└── autres fichiers JavaScript et ressources du projet
```

Cette arborescence présente les principaux éléments du dépôt. Elle n'est pas exhaustive.

**Important :** le dépôt actuel ne contient pas de dossier `supabase/`. Le schéma SQL, les migrations et le code source des fonctions Edge doivent être sauvegardés séparément pour permettre une reconstruction complète du service.

---

## Installer ou reprendre le projet

GL HUB utilise un front-end statique connecté aux services Supabase. Cloner le dépôt permet de récupérer le code de l'interface, mais ne suffit pas à reconstruire toute l'application.

### Prérequis

- Git et un compte GitHub.
- Un projet Supabase.
- Un compte Vercel pour l'hébergement.
- Un projet Google Cloud configuré pour l'authentification OAuth.
- Les sauvegardes du schéma de base de données et du code des fonctions serveur.

### Récupérer le code

```bash
git clone https://github.com/mhdev-x/GL-HUB.git
cd GL-HUB
```

### Configuration Supabase

Le fichier `supabaseClient.js` utilise l'URL du projet Supabase et sa clé publique `anon`.

Pour reconstruire une instance indépendante, il faut également disposer :

- du schéma PostgreSQL et de ses règles RLS ;
- des fonctions RPC utilisées par l'application ;
- des fonctions Edge nécessaires aux accès aux ressources, aux paiements et à la gestion des comptes ;
- de la configuration des buckets privés ;
- des paramètres Realtime et des notifications push.

Ces éléments ne sont pas tous présents dans le dépôt actuel. Il faut donc les sauvegarder séparément.

**Sécurité :** ne place jamais une clé `service_role`, un secret SasPay ou une clé privée VAPID dans le JavaScript public ou dans GitHub.

### Paiements SasPay

L'archive L1 2025-2026 utilise un paiement par matière. Le montant est déterminé côté serveur à partir du tarif enregistré dans la base de données. Les secrets et la configuration du fournisseur de paiement doivent être restaurés séparément.

### Hébergement

GL HUB dispose désormais de son propre nom de domaine personnalisé, **glhub.app**, acheté pour professionnaliser son identité en ligne. Le site est accessible à l'adresse https://www.glhub.app. L'hébergement et le déploiement continu restent assurés par Vercel. Pour déployer une nouvelle instance, configure le dépôt GitHub dans Vercel et vérifie les chemins des fichiers ainsi que les URL autorisées dans Supabase.

---

## Activer la connexion avec Google

Google est **la seule façon de se connecter** à GL HUB : il faut donc le configurer une fois, avant de mettre le site en ligne.

1. **Google Cloud Console** → *APIs & Services* → *Credentials* → *Create credentials* → *OAuth client ID* (type **Web application**).
   - *Authorized JavaScript origins* : l'adresse de ton site, par exemple `https://glhub.vercel.app` (et `http://127.0.0.1:5500` pour tester en local).
   - *Authorized redirect URIs* : `https://<ton-projet>.supabase.co/auth/v1/callback`.
   - Dans *OAuth consent screen*, renseigne le nom « GL HUB » et passe l'application en **production** (sinon seuls les comptes de test peuvent se connecter).
2. **Supabase** → *Authentication* → *Sign In / Providers* → **Google** : active-le et colle le *Client ID* et le *Client Secret*.
3. **Supabase** → *Authentication* → *Sign In / Providers* → active **Allow manual linking of accounts** (nécessaire pour lier un ancien compte, voir plus bas).
4. **Supabase** → *Authentication* → *URL Configuration* :
   - *Site URL* : l'adresse de ton site, par exemple `https://glhub.vercel.app/`
   - *Redirect URLs* : `https://glhub.vercel.app/**` et `http://127.0.0.1:5500/**`

**Un nouvel étudiant** clique sur « Se connecter », puis « Continuer avec Google » : son compte est créé automatiquement, sans formulaire ni mot de passe.

**Si Google refuse la connexion**, c'est souvent parce que le lien a été ouvert dans le navigateur intégré d'une application (par exemple un réseau social) : il suffit d'ouvrir GL HUB dans Chrome ou Safari.

### Anciens comptes (adresse `@gl.com` et mot de passe)

Les comptes créés avant le passage à la connexion Google peuvent nécessiter une liaison avec leur identité Google pour conserver leur historique et leurs droits. Cette procédure concerne les anciens comptes encore présents dans la base.

1. il ouvre la page non liée **`connexion-ancien-compte.html`** et se connecte une dernière fois avec son ancienne adresse et son mot de passe ;
2. il est envoyé sur son **Profil**, où il clique sur **Lier mon compte Google** ;
3. ensuite, il utilise toujours « Continuer avec Google », avec toute sa progression.

> **Administrateur :** si ton compte fait partie des anciens comptes, vérifie que son identité Google est bien liée avant de compter sur cette connexion pour accéder à l'administration.

Un compte Google déjà lié à quelqu'un d'autre ne peut pas être relié une seconde fois : le site l'indique clairement plutôt que de planter. Un étudiant qui oublie son mot de passe ancien se fait aider par l'administrateur.

---


---

## Gérer l'espace L2 (administrateur et responsable)

### Administrateur : page Admin → Espace L2 (`admin-l2.html`)

- **Dépôts en attente** : depuis la version 3.10.0, le responsable et toi publiez directement. Cette liste ne contient que d'éventuels anciens dépôts restés en attente : ouvre chaque fichier ou lien avant de le publier, ou refuse-le avec un motif.
- **Demandes en attente** : compare le numéro WhatsApp affiché (boutons *Copier* et *Ouvrir dans WhatsApp*) avec celui du groupe de la classe, puis **Accepter** ou **Refuser** (avec un motif facultatif). Vérifie aussi que le nom correspond.
- **Matières de la L2** : ajoute une matière en tapant son nom ; une matière ne peut être supprimée que si aucune ressource ne l'utilise.
- **Membres** : nomme un responsable, retire-lui ce rôle, ou retire un membre (il perd l'accès et doit refaire une demande).
- **Ressources publiées** : supprime une ressource (son fichier est supprimé aussi). Le responsable peut le faire aussi, sans attendre l'administrateur.

### Responsable : page Espace responsable (`responsable-l2.html`)

- Dans l'onglet **Ressources**, le bouton **Déposer une ressource** ouvre le formulaire : matière, catégorie, titre, description, puis un fichier (PDF, Word, Excel, PowerPoint, images, archives, code ; 50 Mo maximum) ou, pour la catégorie *Lien*, une adresse (YouTube comprise).
- La ressource est **publiée tout de suite** pour toute la classe : vérifie bien le fichier avant de l'envoyer. La liste *Ressources de la classe* montre ce qui est publié ; une erreur se corrige en **supprimant** la ressource (son fichier est supprimé aussi), puis en la déposant à nouveau.
- Dans l'onglet **Emploi du temps**, le bouton **Modifier l'emploi du temps** permet d'ajouter (avec répétition hebdomadaire), de modifier, d'annuler, de rétablir ou de supprimer une séance, et de copier la semaine précédente.

---

## Vérifier la barre de navigation

La barre de navigation est écrite dans chaque page : pour éviter qu'elle diffère d'une page à l'autre, lance depuis la racine du dépôt, avant un commit :

```bash
python3 verifier-nav.py
```

Le script compare la barre de chaque page publique à celle de `acces-l2.html` et le menu des trois pages d'administration. Il affiche les pages à corriger (code de sortie 1) ou « Toutes les barres de navigation sont identiques ». Il ne modifie aucun fichier.

---

## Documentation et journal des versions

- [**DOCUMENTATION.md**](DOCUMENTATION.md) : comment le projet est né, les étapes suivies, les difficultés rencontrées et un guide pour créer un projet du même genre.
- [**CHANGELOG.md**](CHANGELOG.md) : toutes les évolutions, version par version.
- [**SECURITY.md**](SECURITY.md) : versions maintenues et signalement d'une vulnérabilité.

---

## Contribution

Les contributions sont les bienvenues, notamment pour :

- ajouter ou améliorer des ressources pédagogiques
- corriger un bug ou améliorer l'interface
- proposer une nouvelle fonctionnalité

Étapes :

1. **Forker** le projet
2. **Créer une branche** (`git checkout -b feature/amelioration`)
3. **Commit** tes changements (`git commit -m "feat: ..."`)
4. **Pousser** la branche (`git push origin feature/amelioration`)
5. **Ouvrir une Pull Request**

Avant de proposer un changement qui touche la barre de navigation, lance `python3 verifier-nav.py`.

---

## Remerciements

Un grand merci à mes camarades **Mouhamed Diop** et **Mory Ndour**, qui m'ont fait découvrir **Supabase**. Grâce à eux, j'ai pu gérer la base de données, l'authentification et la partie serveur de cette plateforme. Le récit complet est dans la [documentation du projet](DOCUMENTATION.md#remerciements).

Merci aussi à mes camarades de classe, qui ont découvert GL HUB lors de l'examen pratique du premier semestre et qui l'utilisent aujourd'hui.

---

## Auteur

**Mohamed BATHILY** – Étudiant en Génie Logiciel

- GitHub : [@mhdev-x](https://github.com/mhdev-x)
- Projet : [GL HUB](https://github.com/mhdev-x/GL-HUB)

---

## Licence

Ce projet est sous licence **MIT** : voir le fichier [LICENSE](LICENSE) pour plus de détails.

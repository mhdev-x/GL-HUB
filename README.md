# GL HUB

**Une plateforme pour centraliser les ressources pédagogiques du Génie Logiciel.**

[![Site web](https://img.shields.io/badge/Site-glhub.app-0B204C?style=flat-square)](https://www.glhub.app)
[![Licence MIT](https://img.shields.io/badge/Licence-MIT-FFB800?style=flat-square)](LICENSE)

GL HUB est une plateforme web conçue pour faciliter l'accès aux ressources pédagogiques des étudiants en Génie Logiciel. Elle permet de retrouver les cours, TD, examens et autres documents dans des espaces organisés par classe et par matière.

Le projet a commencé le **5 mars 2026** comme un catalogue statique réalisé dans le cadre d'un examen de Technologies Web. Il a progressivement évolué vers une plateforme utilisant une base de données, l'authentification, le stockage privé, des fonctions serveur, des notifications et une application web progressive (PWA).

**Site officiel : [https://www.glhub.app](https://www.glhub.app)**

Le nom de domaine `glhub.app` a été acheté pour le projet. L'ancienne adresse Vercel n'est plus l'adresse officielle à communiquer.

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Espaces disponibles](#espaces-disponibles)
- [Messagerie privée](#messagerie-privée)
- [Technologies utilisées](#technologies-utilisées)
- [Architecture générale](#architecture-générale)
- [Sécurité](#sécurité)
- [Installation et configuration](#installation-et-configuration)
- [Authentification](#authentification)
- [Application PWA](#application-pwa)
- [Administration](#administration)
- [Documentation](#documentation)
- [Licence](#licence)
- [Auteur](#auteur)

---

## Fonctionnalités

Les espaces actifs **L1 Génie Logiciel 2026–2027** et **L2 Génie Logiciel 2026–2027** disposent des mêmes fonctionnalités générales.

### Ressources pédagogiques

- Organisation des ressources par classe et par matière.
- Classement par catégories : cours, TD, examens, liens et autres documents.
- Consultation et recherche des ressources.
- Lecture en ligne des formats pris en charge.
- Téléchargement des documents.
- Affichage des liens vidéo YouTube avec aperçu et lecteur intégré lorsque disponible.
- Gestion des ressources par les personnes autorisées.

### Emploi du temps

- Consultation de l'emploi du temps de la classe.
- Organisation des séances.
- Affichage des modifications et des annulations.
- Mise à jour des informations pour les étudiants.
- Gestion réservée aux personnes disposant des autorisations nécessaires.

### Notifications

- Notifications relatives aux nouvelles ressources.
- Notifications relatives aux changements de l'emploi du temps.
- Notifications push sur les appareils et navigateurs compatibles, après autorisation de l'utilisateur.

### Gestion des classes et des membres

- Espaces distincts pour les promotions.
- Gestion des membres et des accès.
- Rôles adaptés aux responsabilités de chacun.
- Outils de gestion réservés à l'administrateur et aux responsables autorisés.

### Profil utilisateur

- Consultation des informations du compte.
- Accès aux fonctionnalités personnelles disponibles.
- Gestion de la liaison du compte Google pour les anciens comptes concernés.

### Messagerie privée

- Échanges privés entre l'administrateur et les utilisateurs.
- Consultation des messages depuis le profil utilisateur.
- Interface de gestion des messages côté administration.
- Actualisation des messages et des indicateurs de messages non lus lorsque le temps réel est disponible.

La messagerie n'est pas un espace de discussion entre étudiants : les utilisateurs ne disposent pas d'une messagerie entre eux ni d'un salon de discussion collectif.

---

## Espaces disponibles

GL HUB distingue les archives pédagogiques des espaces de classe actifs.

| Espace | Période | Statut | Description |
|---|---|---|---|
| Archive L1 Génie Logiciel | 2025–2026 | Archive (gratuite) | Ressources de l'ancienne promotion, accessibles avec un compte connecté |
| L1 Génie Logiciel | 2026–2027 | Actif | Espace pédagogique de la promotion actuelle |
| L2 Génie Logiciel | 2026–2027 | Actif | Espace pédagogique de la promotion actuelle |

Les deux espaces actifs, L1 et L2, disposent des mêmes fonctionnalités générales : ressources pédagogiques, emploi du temps, notifications, gestion des membres et messagerie privée avec l'administrateur.

Chaque classe conserve ses propres données, ressources, membres et paramètres d'accès. Les modalités d'accès peuvent varier selon l'espace.

### Archive L1 2025–2026

L'archive regroupe les ressources de cinq matières :

| Matière | Contenu |
|---|---|
| Algorithmique | Notions préliminaires, structures conditionnelles et itératives, types composés, chaînes, tableaux et programmation modulaire |
| Langage C | Généralités, structures conditionnelles et itératives, types composés, chaînes, tableaux et programmation modulaire |
| Base de Données | Merise, MCD, modèle entité-association, SGBD et introduction au SQL |
| Systèmes d'Exploitation | Windows : dossiers, fichiers, utilisateurs locaux, restauration et tâches planifiées |
| Technologies Web | HTML, CSS, JavaScript, DOM et Web Storage |

**Accès aux ressources :** les ressources concernées sont accessibles aux utilisateurs authentifiés, sans paiement requis. Les contrôles d'accès sont effectués côté serveur.

---

## Messagerie privée

GL HUB propose une messagerie destinée aux échanges entre l'administrateur et les utilisateurs.

- **Côté utilisateur :** la messagerie est accessible depuis la page Profil.
- **Côté administrateur :** les messages sont gérés depuis l'interface d'administration dédiée.
- **Temps réel :** les nouveaux messages et les changements d'état peuvent être actualisés grâce à Supabase Realtime.

Cette fonctionnalité ne permet pas aux étudiants de communiquer entre eux. L'ancienne discussion de classe, qui avait existé dans l'espace L2, a été retirée.

---

## Technologies utilisées

| Technologie | Utilisation |
|---|---|
| HTML5 | Structure des pages |
| CSS3 | Mise en forme, responsive design et thèmes |
| JavaScript | Interactions et logique côté navigateur |
| PostgreSQL | Base de données relationnelle |
| Supabase Auth | Authentification des utilisateurs |
| Supabase Storage | Stockage des fichiers |
| Supabase Realtime | Synchronisation des changements |
| Supabase Edge Functions | Opérations et vérifications côté serveur |
| Vercel | Hébergement et déploiement |
| Git et GitHub | Gestion du code source et historique |
| Font Awesome | Icônes |
| PWA | Installation de la plateforme comme application web progressive |

Le projet utilise volontairement HTML, CSS et JavaScript sans framework front-end.

---

## Architecture générale

GL HUB repose sur une architecture séparant l'interface utilisateur, les données et les opérations sensibles.

```text
GL HUB
│
├── Interface web
│   ├── HTML
│   ├── CSS
│   └── JavaScript
│
├── Supabase
│   ├── PostgreSQL
│   ├── Auth
│   ├── Storage
│   ├── Realtime
│   ├── Row Level Security (RLS)
│   └── Edge Functions
│
├── Application PWA
│   ├── manifest.json
│   ├── service worker
│   └── gestion de l'installation
│
└── Déploiement
    ├── GitHub
    └── Vercel
```

### Navigation

La navigation est construite par script et non recopiée dans chaque page :

| Fichier | Rôle |
|---|---|
| `JS/navigation/nav-etudiant.js` et `STYLES/navigation/nav.css` | Barre étudiant (ordinateur et téléphone) |
| `JS/navigation/admin-nav.js` et `STYLES/navigation/admin-nav.css` | Navigation de l'administration |
| `JS/navigation/classes-nav.js` | Liste des classes et panneau « Classes » |
| `outils/verifier-nav.py` | Vérifie le branchement de la navigation sur chaque page |

Pour ajouter une classe, voir la section « La navigation » de `DOCUMENTATION.md`.

### Identité visuelle

Les couleurs principales du projet sont :

- Bleu : `#0B204C`
- Jaune : `#FFB800`

Les thèmes clair et sombre sont gérés à partir des styles partagés du projet.

---

## Sécurité

La sécurité ne repose pas uniquement sur les contrôles de l'interface.

GL HUB utilise notamment :

- **Row Level Security (RLS)** pour contrôler les accès aux données.
- Des règles SQL et des triggers pour encadrer les opérations sensibles.
- Des buckets privés Supabase Storage pour les fichiers protégés.
- Des Edge Functions pour effectuer les vérifications d'accès côté serveur.
- Une séparation des rôles et des permissions selon les espaces.
- L'affichage des contenus utilisateurs comme du texte, notamment avec `textContent`, afin d'éviter leur interprétation comme du code HTML.

Les fichiers privés ne doivent pas être rendus accessibles par de simples liens publics réutilisables. Les opérations sensibles doivent être contrôlées côté serveur.

La clé `service_role` de Supabase ne doit jamais être exposée dans le code exécuté par le navigateur.

---

## Installation et configuration

GL HUB est un projet front-end sans étape de compilation imposée par un framework. Son fonctionnement dépend toutefois de la configuration du projet Supabase et des services associés.

### Prérequis

- Git
- Un navigateur web récent
- Un compte GitHub
- Un projet Supabase
- Un environnement de déploiement compatible, comme Vercel

### Récupérer le projet

```bash
git clone https://github.com/mhdev-x/GL-HUB.git
cd GL-HUB
```

### Configuration Supabase

Pour exécuter une copie du projet, il faut disposer de son propre projet Supabase et configurer les éléments nécessaires :

1. La base de données PostgreSQL et ses migrations SQL.
2. L'authentification Google dans Supabase Auth.
3. Les URL de redirection autorisées.
4. Les buckets de stockage nécessaires.
5. Les politiques RLS et les triggers.
6. Les Edge Functions utilisées par les fonctionnalités du projet.
7. Les secrets nécessaires aux fonctions serveur.

Les paramètres publics nécessaires au client doivent être configurés dans le fichier ou le mécanisme de configuration prévu par le projet. Ne jamais intégrer une clé secrète dans le JavaScript livré au navigateur.

Les noms des tables, fonctions et variables d'environnement doivent être repris depuis les fichiers et migrations réellement présents dans le dépôt. Il ne faut pas créer des noms de remplacement arbitraires.

### Lancement local

Le projet étant constitué de pages statiques, il peut être servi avec un serveur HTTP local. Par exemple, avec Python :

```bash
python3 -m http.server 8000
```

Ouvrir ensuite :

```text
http://localhost:8000
```

Certaines fonctionnalités ne fonctionneront pas tant que Supabase, Google OAuth, les fonctions serveur et leurs paramètres n'auront pas été configurés.

---

## Authentification

La connexion actuelle repose sur **Google** via Supabase Auth.

Le parcours normal est le suivant :

1. L'utilisateur choisit « Continuer avec Google ».
2. Il autorise la connexion avec son compte Google.
3. Supabase Auth gère l'authentification et la session.
4. GL HUB applique les règles d'accès correspondant à son compte et à la classe concernée.

Les anciens comptes créés avec une adresse institutionnelle et un mot de passe appartiennent à l'ancien système. Une procédure de liaison Google a été prévue pour les comptes concernés afin de conserver leur historique et leurs droits.

---

## Application PWA

GL HUB peut être installé comme une application sur les appareils et navigateurs compatibles.

La PWA s'appuie notamment sur :

- un fichier `manifest.json` ;
- un service worker ;
- la gestion de l'installation ;
- la gestion du cache de certaines ressources ;
- les notifications push lorsque le navigateur et l'appareil les prennent en charge.

L'installation permet d'accéder à GL HUB depuis une icône sur l'écran d'accueil ou le bureau, sans passer systématiquement par la saisie de l'adresse du site.

Les fonctionnalités hors ligne restent limitées aux éléments prévus dans le cache. L'accès aux données privées et aux ressources protégées nécessite toujours les contrôles et services correspondants.

---

## Administration

Les fonctions d'administration sont réservées aux comptes autorisés.

Selon les permissions attribuées, les responsables et l'administrateur peuvent notamment :

- gérer les ressources pédagogiques de leur classe ;
- organiser les contenus par matière et catégorie ;
- consulter et gérer les membres ;
- intervenir sur l'emploi du temps ;
- gérer les notifications liées à leur espace ;
- traiter les messages privés reçus par l'administration, pour le compte autorisé.

Les responsables sont limités à leur classe. L'administrateur dispose des permissions globales prévues par les règles de sécurité.

---

## Documentation

Les documents suivants complètent ce README :

| Fichier | Rôle |
|---|---|
| `README.md` | Présentation du projet, installation et administration |
| `DOCUMENTATION.md` | Histoire du projet, choix techniques, difficultés et guide de réalisation |
| `CHANGELOG.md` | Historique chronologique des évolutions |
| `SECURITY.md` | Politique de sécurité et signalement des vulnérabilités |
| `LICENSE` | Licence du projet |

---

## Perspectives

GL HUB constitue également une base de réflexion pour une évolution plus large appelée **ISI HUB**.

L'objectif envisagé serait de proposer, à terme, un environnement numérique pouvant accueillir plusieurs filières de l'ISI Keur Massar. Cette perspective reste un projet futur : GL HUB n'est pas une plateforme officiellement adoptée ou administrée par l'établissement.

---

## Licence

Ce projet est distribué sous licence **MIT**. Voir le fichier [LICENSE](LICENSE).

## Auteur

**Mohamed BATHILY**  
Étudiant en Génie Logiciel  
GitHub : [@mhdev-x](https://github.com/mhdev-x)

Site officiel : [https://www.glhub.app](https://www.glhub.app)

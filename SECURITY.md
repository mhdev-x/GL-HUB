# Politique de sécurité

GL HUB est une plateforme éducative utilisée par de vraies classes. La protection des données des étudiants (comptes, coordonnées, ressources et messages) est une priorité.

Merci de contribuer à la sécurité du projet en signalant tout comportement suspect ou toute vulnérabilité.

## Versions maintenues

Seule la dernière version stable reçoit des correctifs de sécurité. La version actuelle est indiquée dans le [journal des versions](CHANGELOG.md).

| Version | Maintenue |
|---|---|
| 3.12.x | :white_check_mark: |
| Versions antérieures | :x: |

## Signaler une vulnérabilité

**Ne publie pas une faille avant qu'elle soit corrigée**, que ce soit dans une issue publique ou dans un espace communautaire.

Tu peux me la signaler en privé :

1. **Depuis GitHub :** sur la page du dépôt, onglet **Security**, puis **Report a vulnerability**, si cette fonctionnalité est disponible.
2. **Par message :** contacte-moi via mon profil GitHub, [@mhdev-x](https://github.com/mhdev-x), en demandant un échange privé.

Si tu es étudiant et que tu constates un problème d'accès (par exemple, tu vois le contenu d'une classe dont tu ne fais pas partie ou tu peux effectuer une action réservée à l'administration), préviens-moi directement.

### Informations utiles à fournir

- La page ou la fonctionnalité concernée ;
- Les étapes permettant de reproduire le problème ;
- Le résultat obtenu et le comportement attendu ;
- Ton navigateur et ton appareil.

### Traitement du signalement

Je confirme la réception du signalement dès que possible. Si la vulnérabilité est confirmée, je prépare une correction et j'en indique les changements dans le journal des versions. Si elle n'est pas confirmée, je t'explique pourquoi.

## Règles pour tester

- Utilise uniquement tes propres comptes ou un environnement de test autorisé.
- N'accède pas aux données des autres étudiants et ne les copie pas.
- Ne réalise aucun test susceptible de perturber le service.
- Ne supprime et ne modifie pas les données d'autres utilisateurs.
- Ne tente pas de contourner les droits d'accès.

## Périmètre couvert

Cette politique concerne notamment :

- Le site : pages HTML, scripts JavaScript et feuilles de style ;
- L'authentification et la gestion des comptes ;
- Les règles de sécurité de la base de données (RLS et triggers) ;
- Les fonctions serveur Supabase utilisées par l'application, notamment `resource-access`, `l2-resource-access`, `saspay-paiement`, `saspay-webhook`, `verifier-paiement`, `supprimer-mon-compte` et `reinitialiser-mot-de-passe-etudiant` ;
- Les buckets de stockage privés ;
- Les notifications et les abonnements Web Push ;
- Les mécanismes de paiement SasPay.

Les vulnérabilités propres aux plateformes tierces (Supabase, Vercel, GitHub ou Google) doivent également être signalées à leurs équipes respectives.

## Principes de sécurité

- Les droits d'accès doivent être contrôlés côté serveur et par les règles RLS, et non uniquement par l'interface.
- Les ressources protégées sont stockées dans des buckets privés.
- Les fonctions serveur vérifient les autorisations nécessaires avant de traiter les demandes sensibles.
- Les textes saisis par les utilisateurs sont affichés comme du texte, notamment avec `textContent`, afin d'éviter leur interprétation comme du code HTML.
- La clé publique `anon` de Supabase peut être utilisée côté navigateur, mais elle ne remplace jamais les règles RLS.
- La clé `service_role`, les secrets SasPay et les clés privées VAPID ne doivent jamais être exposés dans le JavaScript public ou dans le dépôt GitHub.
- Les opérations sensibles doivent être vérifiées côté serveur.

Pour davantage de détails sur l'architecture, consulte la section « Sécurité » du [README](README.md).

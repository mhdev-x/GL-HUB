#!/usr/bin/env python3
# ==========================================================================
# Verifie la navigation de GL HUB.
# Analyse les veritables balises HTML sans confondre commentaires et scripts.
#
# Utilisation :
#     python3 outils/verifier-nav.py
#     python3 outils/verifier-nav.py chemin/vers/les/pages
#
# Aucune modification des fichiers HTML.
# Code de sortie : 0 si tout est correct, 1 sinon.
# ==========================================================================

import os
import sys
import glob
from html.parser import HTMLParser

DOSSIER = sys.argv[1] if len(sys.argv) > 1 else "."

CHEMIN_NAV = "JS/navigation/nav-etudiant.js"
CHEMIN_ADMIN = "JS/navigation/admin-nav.js"
CSS_NAV = "STYLES/navigation/nav.css"
CSS_ADMIN = "STYLES/navigation/admin-nav.css"

ANCIENS_IDS_PUBLICS = {
    "zoneAuthNav",
    "boutonMenuMobile",
    "declencheurClasses",
    "sousMenuClasses",
}

ANCIENS_IDS_ADMIN = {
    "boutonDeconnexionAdmin",
    "badgeMessagesAdmin",
    "boutonMenuMobile",
}


class AnalyseurHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts = []
        self.feuilles = []
        self.ids = set()
        self.nav_ids = set()
        self.viewport = False

    def handle_starttag(self, tag, attrs):
        attributs = dict(attrs)

        identifiant = attributs.get("id")
        if identifiant:
            self.ids.add(identifiant)

        if tag == "nav" and identifiant:
            self.nav_ids.add(identifiant)

        if tag == "script":
            src = attributs.get("src")
            if src:
                self.scripts.append(src)

        if tag == "link":
            rel = attributs.get("rel", "").lower().split()
            href = attributs.get("href")
            if href and "stylesheet" in rel:
                self.feuilles.append(href)

        if tag == "meta" and attributs.get("name", "").lower() == "viewport":
            self.viewport = "viewport-fit=cover" in attributs.get("content", "")


def analyser(chemin):
    with open(chemin, encoding="utf-8") as fichier:
        contenu = fichier.read()

    analyseur = AnalyseurHTML()
    analyseur.feed(contenu)
    analyseur.close()
    return analyseur


def verifier_page_publique(nom, analyseur):
    problemes = []

    if "navPrincipale" not in analyseur.nav_ids:
        problemes.append("conteneur navPrincipale absent")

    scripts = analyseur.scripts

    if CHEMIN_NAV not in scripts:
        problemes.append(f"script {CHEMIN_NAV} absent")
    else:
        position_nav = scripts.index(CHEMIN_NAV)

        for dependance in (
            "JS/commun/auth.js",
            "JS/navigation/classes-nav.js",
        ):
            if dependance in scripts and scripts.index(dependance) < position_nav:
                problemes.append(
                    f"{CHEMIN_NAV} doit etre charge avant {dependance}"
                )

    if not analyseur.feuilles or analyseur.feuilles[-1] != CSS_NAV:
        derniere = analyseur.feuilles[-1] if analyseur.feuilles else "aucune"
        problemes.append(
            f"{CSS_NAV} doit etre la derniere feuille CSS (derniere : {derniere})"
        )

    if not analyseur.viewport:
        problemes.append("viewport-fit=cover absent de la meta viewport")

    anciens = sorted(analyseur.ids & ANCIENS_IDS_PUBLICS)
    if anciens:
        problemes.append(
            "anciens identifiants ecrits en dur : " + ", ".join(anciens)
        )

    return problemes


def verifier_page_admin(nom, analyseur):
    problemes = []

    if "navAdmin" not in analyseur.nav_ids:
        problemes.append("conteneur navAdmin absent")

    scripts = analyseur.scripts

    if CHEMIN_ADMIN not in scripts:
        problemes.append(f"script {CHEMIN_ADMIN} absent")
    else:
        position_nav = scripts.index(CHEMIN_ADMIN)

        scripts_admin = [
            src for src in scripts
            if src in (
                "JS/administration/admin.js",
                "JS/administration/admin-l2.js",
                "JS/administration/admin-messages.js",
            )
        ]

        for script in scripts_admin:
            if scripts.index(script) < position_nav:
                problemes.append(
                    f"{CHEMIN_ADMIN} doit etre charge avant {script}"
                )

    if not analyseur.feuilles or analyseur.feuilles[-1] != CSS_ADMIN:
        derniere = analyseur.feuilles[-1] if analyseur.feuilles else "aucune"
        problemes.append(
            f"{CSS_ADMIN} doit etre la derniere feuille CSS (derniere : {derniere})"
        )

    if not analyseur.viewport:
        problemes.append("viewport-fit=cover absent de la meta viewport")

    anciens = sorted(analyseur.ids & ANCIENS_IDS_ADMIN)
    if anciens:
        problemes.append(
            "identifiants admin ecrits en dur : " + ", ".join(anciens)
        )

    return problemes


erreurs = 0

print("Pages publiques")

for chemin in sorted(glob.glob(os.path.join(DOSSIER, "*.html"))):
    nom = os.path.basename(chemin)

    if nom.startswith(("admin", "google", "offline", "404")):
        continue

    analyseur = analyser(chemin)

    if "navPrincipale" not in analyseur.nav_ids:
        continue

    problemes = verifier_page_publique(nom, analyseur)

    if problemes:
        erreurs += 1
        print(f"  [A CORRIGER] {nom}")
        for probleme in problemes:
            print(f"       - {probleme}")
    else:
        print(f"  [ok]         {nom}")


print("\nPages d'administration")

for chemin in sorted(glob.glob(os.path.join(DOSSIER, "admin*.html"))):
    nom = os.path.basename(chemin)
    analyseur = analyser(chemin)

    problemes = verifier_page_admin(nom, analyseur)

    if problemes:
        erreurs += 1
        print(f"  [A CORRIGER] {nom}")
        for probleme in problemes:
            print(f"       - {probleme}")
    else:
        print(f"  [ok]         {nom}")


print()

if erreurs:
    print(f"{erreurs} page(s) a corriger.")
    sys.exit(1)

print("Toutes les pages controlees sont correctement branchees.")

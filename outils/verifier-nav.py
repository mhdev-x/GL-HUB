#!/usr/bin/env python3
# ==========================================================================
# Verifie que la navigation de GL HUB est correctement branchee sur chaque page.
#
# Utilisation, depuis la racine du depot :
#     python3 outils/verifier-nav.py
#
# Pages publiques : chacune doit contenir
#  - le conteneur <nav id="navPrincipale"> ;
#  - le script nav-etudiant.js, place AVANT auth.js et classes-nav.js ;
#  - STYLES/nav.css comme DERNIERE feuille de style du <head> ;
#  - viewport-fit=cover dans la meta viewport ;
#  - aucun ancien identifiant de nav ecrit en dur dans la page (zoneAuthNav, boutonMenuMobile...).
#
# Pages d'administration (admin*.html) : meme controle avec <nav id="navAdmin">, admin-nav.js
# (place avant les scripts de la page), STYLES/admin-nav.css en derniere feuille et viewport-fit=cover.
#
# Code de sortie : 0 si tout est bon, 1 sinon (pratique avant un commit).
# Aucune modification n'est faite : le script ne fait que lire les fichiers.
# ==========================================================================
import glob
import os
import re
import sys

DOSSIER = sys.argv[1] if len(sys.argv) > 1 else "."
ANCIENS_IDS = ["zoneAuthNav", "boutonMenuMobile", "declencheurClasses", "sousMenuClasses"]


def lire(chemin):
    with open(chemin, encoding="utf-8") as fichier:
        return fichier.read()


erreurs = 0
print("Pages publiques")
for chemin in sorted(glob.glob(os.path.join(DOSSIER, "*.html"))):
    nom = os.path.basename(chemin)
    if nom.startswith(("admin", "google", "offline")):
        continue
    html = lire(chemin)
    if "<nav" not in html and "navPrincipale" not in html:
        continue

    problemes = []
    if 'id="navPrincipale"' not in html:
        problemes.append('conteneur <nav id="navPrincipale"> absent')
    position_nav = html.find("nav-etudiant.js")
    if position_nav == -1:
        problemes.append("script nav-etudiant.js absent")
    else:
        for autre in ("auth.js", "classes-nav.js"):
            position = html.find(autre)
            if position != -1 and position < position_nav:
                problemes.append(f"nav-etudiant.js doit etre place avant {autre}")
    tete = html.split("</head>")[0]
    feuilles = re.findall(r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"', tete)
    if "STYLES/nav.css" not in feuilles:
        problemes.append("STYLES/nav.css absent du <head>")
    elif not feuilles[-1].endswith("STYLES/nav.css"):
        problemes.append(f"nav.css doit etre la derniere feuille de style (derniere : {feuilles[-1]})")
    if "viewport-fit=cover" not in html:
        problemes.append("viewport-fit=cover absent de la meta viewport")
    anciens = [i for i in ANCIENS_IDS if f'id="{i}"' in html]
    if anciens:
        problemes.append("anciens identifiants encore ecrits en dur : " + ", ".join(anciens))

    if problemes:
        erreurs += 1
        print(f"  [A CORRIGER] {nom}")
        for p in problemes:
            print(f"       - {p}")
    else:
        print(f"  [ok]         {nom}")

print("\nPages d'administration")
for chemin in sorted(glob.glob(os.path.join(DOSSIER, "admin*.html"))):
    nom = os.path.basename(chemin)
    html = lire(chemin)

    problemes = []
    if 'id="navAdmin"' not in html:
        problemes.append('conteneur <nav id="navAdmin"> absent')
    position_nav = html.find("admin-nav.js")
    if position_nav == -1:
        problemes.append("script admin-nav.js absent")
    else:
        # admin-nav.js doit passer avant les scripts de la page, qui cherchent #boutonDeconnexionAdmin
        for autre in re.findall(r'<script src="(admin[a-z0-9-]*\.js)"', html):
            if autre != "admin-nav.js" and html.find(autre) < position_nav:
                problemes.append(f"admin-nav.js doit etre place avant {autre}")
    tete = html.split("</head>")[0]
    feuilles = re.findall(r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"', tete)
    if "STYLES/admin-nav.css" not in feuilles:
        problemes.append("STYLES/admin-nav.css absent du <head>")
    elif not feuilles[-1].endswith("STYLES/admin-nav.css"):
        problemes.append(f"admin-nav.css doit etre la derniere feuille de style (derniere : {feuilles[-1]})")
    if "viewport-fit=cover" not in html:
        problemes.append("viewport-fit=cover absent de la meta viewport")
    anciens = [i for i in ("boutonDeconnexionAdmin", "badgeMessagesAdmin", "boutonMenuMobile") if f'id="{i}"' in html]
    if anciens:
        problemes.append("identifiants ecrits en dur (ils sont maintenant crees par admin-nav.js) : " + ", ".join(anciens))

    if problemes:
        erreurs += 1
        print(f"  [A CORRIGER] {nom}")
        for p in problemes:
            print(f"       - {p}")
    else:
        print(f"  [ok]         {nom}")

print()
if erreurs:
    print(f"{erreurs} page(s) a corriger.")
    sys.exit(1)
print("Toutes les pages sont correctement branchees.")

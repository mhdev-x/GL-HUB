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
# Pages d'administration (admin*.html) : tant qu'elles n'ont pas migre vers admin-nav.js,
# memes liens, dans le meme ordre. Apres migration : admin-nav.js present.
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


def liens_menu(html):
    nav = re.search(r"<nav\b.*?</nav>", html, re.S)
    menu = re.search(r'<ul class="menu">(.*?)(?=<li class="item-recherche">|</ul>)', nav.group(0) if nav else "", re.S)
    if not menu:
        return []
    return re.findall(r'<(?:a|button)\b[^>]*?(?:href="([^"]+)"|id="([^"]+)")', menu.group(1))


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
modele = None
for chemin in sorted(glob.glob(os.path.join(DOSSIER, "admin*.html"))):
    nom = os.path.basename(chemin)
    html = lire(chemin)
    if "admin-nav.js" in html:
        print(f"  [ok]         {nom} (admin-nav.js)")
        continue
    liens = liens_menu(html)
    if modele is None:
        modele = (nom, liens)
    if liens != modele[1]:
        erreurs += 1
        print(f"  [A CORRIGER] {nom} : liens {[l[0] or l[1] for l in liens]} au lieu de {[l[0] or l[1] for l in modele[1]]}")
    else:
        print(f"  [ok]         {nom}")

print()
if erreurs:
    print(f"{erreurs} page(s) a corriger.")
    sys.exit(1)
print("Toutes les pages sont correctement branchees.")

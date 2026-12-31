#!/usr/bin/env python3
# ==========================================================================
# Migre les pages admin de GL HUB vers la nouvelle navigation (JS/navigation/admin-nav.js).
#
# Pour chacune des pages admin*.html, le script :
#   1. remplace l'ancien bloc <nav> ... </nav> par deux lignes :
#          <nav id="navAdmin" class="nav-adm-haut" aria-label="Barre d'administration"></nav>
#          <script src="JS/navigation/admin-nav.js"></script>
#   2. ajoute <link rel="stylesheet" href="STYLES/navigation/admin-nav.css"> juste avant </head>
#      (admin-nav.css doit etre la DERNIERE feuille de style de la page) ;
#   3. ajoute viewport-fit=cover dans la balise meta viewport.
#
# La garde d'acces admin (dans le <head>) n'est pas touchee.
#
# Utilisation, depuis la racine du depot :
#     python3 outils/migrer-admin-nav.py --simulation     (n'ecrit rien)
#     python3 outils/migrer-admin-nav.py                  (modifie les fichiers)
#
# Relancable sans risque : une page deja migree est ignoree.
# Pense a faire un commit (ou une copie du dossier) AVANT de le lancer.
# ==========================================================================
import glob
import os
import re
import sys

args = [a for a in sys.argv[1:] if not a.startswith("--")]
DOSSIER = args[0] if args else "."
SIMULATION = "--simulation" in sys.argv

BLOC_NAV = (
    '<nav id="navAdmin" class="nav-adm-haut" aria-label="Barre d\'administration"></nav>\n'
    '    <script src="JS/navigation/admin-nav.js"></script>'
)
LIEN_CSS = '    <link rel="stylesheet" href="STYLES/navigation/admin-nav.css">\n'

total = 0
for chemin in sorted(glob.glob(os.path.join(DOSSIER, "admin*.html"))):
    nom = os.path.basename(chemin)

    with open(chemin, encoding="utf-8", newline="") as f:
        html = f.read()

    if 'id="navAdmin"' in html:
        print(f"  [deja migree] {nom}")
        continue

    nav = re.search(r"<nav\b[^>]*>.*?</nav>", html, re.S)
    if not nav or "boutonDeconnexionAdmin" not in nav.group(0):
        print(f"  [ignoree]     {nom} : barre admin introuvable")
        continue

    actions = ["nav remplacee"]
    nouveau = html[:nav.start()] + BLOC_NAV + html[nav.end():]

    if "STYLES/navigation/admin-nav.css" not in nouveau:
        nouveau, n = re.subn(r"(?<!\S)(</head>)", lambda m: LIEN_CSS + m.group(1), nouveau, count=1)
        actions.append("admin-nav.css ajoute" if n else "ATTENTION : </head> introuvable, ajoute admin-nav.css a la main")

    def corriger_viewport(m):
        if "viewport-fit" in m.group(2):
            return m.group(0)
        actions.append("viewport-fit=cover ajoute")
        return m.group(1) + m.group(2).rstrip() + ", viewport-fit=cover" + m.group(3)

    nouveau = re.sub(r'(<meta\s+name="viewport"\s+content=")([^"]*)(")', corriger_viewport, nouveau, count=1)

    print(f"  [{'a faire' if SIMULATION else 'migree'}]     {nom} : {', '.join(actions)}")
    total += 1

    if not SIMULATION:
        with open(chemin, "w", encoding="utf-8", newline="") as f:
            f.write(nouveau)

print()
if SIMULATION:
    print(f"Simulation terminee : {total} page(s) seraient modifiees. Rien n'a ete ecrit.")
else:
    print(f"Termine : {total} page(s) modifiees. Lance ensuite : python3 outils/verifier-nav.py")

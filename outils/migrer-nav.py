#!/usr/bin/env python3
# ==========================================================================
# Migre les pages publiques de GL HUB vers la nouvelle barre de navigation.
#
# Pour chaque page publique (pas les pages admin*, google*, offline) le script :
#   1. remplace l'ancien gros bloc <nav> ... </nav> par deux lignes :
#          <nav id="navPrincipale" class="nav-gl" aria-label="Navigation principale"></nav>
#          <script src="JS/navigation/nav-etudiant.js"></script>
#   2. ajoute <link rel="stylesheet" href="STYLES/navigation/nav.css"> juste avant </head>
#      (nav.css doit etre la DERNIERE feuille de style de la page) ;
#   3. ajoute viewport-fit=cover dans la balise meta viewport
#      (sans cela, env(safe-area-inset-bottom) vaut 0 sur iPhone).
#
# Utilisation, depuis la racine du depot :
#     python3 outils/migrer-nav.py --simulation     (n'ecrit rien, montre ce qui serait fait)
#     python3 outils/migrer-nav.py                  (modifie les fichiers)
#
# Le script peut etre relance sans risque : une page deja migree est ignoree.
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
    '<nav id="navPrincipale" class="nav-gl" aria-label="Navigation principale"></nav>\n'
    '    <script src="JS/navigation/nav-etudiant.js"></script>'
)
LIEN_CSS = '    <link rel="stylesheet" href="STYLES/navigation/nav.css">\n'

total = 0
for chemin in sorted(glob.glob(os.path.join(DOSSIER, "*.html"))):
    nom = os.path.basename(chemin)
    if nom.startswith(("admin", "google", "offline")):
        continue

    with open(chemin, encoding="utf-8", newline="") as f:
        html = f.read()

    if 'id="navPrincipale"' in html:
        print(f"  [deja migree] {nom}")
        continue

    nav = re.search(r"<nav\b[^>]*>.*?</nav>", html, re.S)
    if not nav or "zoneAuthNav" not in nav.group(0):
        print(f"  [ignoree]     {nom} : pas de barre de navigation principale")
        continue

    actions = ["nav remplacee"]
    nouveau = html[:nav.start()] + BLOC_NAV + html[nav.end():]

    if "STYLES/navigation/nav.css" not in nouveau:
        nouveau, n = re.subn(r"(?<!\S)(</head>)", lambda m: LIEN_CSS + m.group(1), nouveau, count=1)
        if n:
            actions.append("nav.css ajoute")
        else:
            actions.append("ATTENTION : </head> introuvable, ajoute nav.css a la main")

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

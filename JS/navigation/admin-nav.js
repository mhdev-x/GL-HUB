// =====================================================================
// GL HUB : barre de navigation ADMIN (ordinateur + téléphone)
//
// Un SEUL fichier construit la navigation des trois pages admin
// (admin.html, admin-messages.html, admin-l2.html). Dans chaque page, il ne reste que :
//
//     <nav id="navAdmin" class="nav-adm-haut" aria-label="Barre d'administration"></nav>
//     <script src="JS/navigation/admin-nav.js"></script>
//
// Ce que le script fabrique :
//  - ordinateur : une barre latérale à gauche (largeur fixe, repliable en icônes
//    seules) avec Étudiants, Messages (pastille), Espace L2, puis, séparés en bas,
//    « Retour au site » et « Se déconnecter » ;
//    et en haut : le titre de la section, la cloche et le bouton de thème ;
//  - téléphone : barre fine en haut + barre d'onglets fixe en bas
//    (Étudiants, Messages avec pastille, L1, L2, Plus). « Plus » ouvre une feuille :
//    Retour au site, Mon profil, Se déconnecter.
//
// À CONSERVER (les scripts admin.js, admin-messages.js et admin-l2.js s'en servent) :
//    #boutonDeconnexionAdmin   (dans la barre latérale)
//    #badgeMessagesAdmin       (la pastille « Messages » de la barre latérale)
// Sur téléphone, les éléments équivalents sont des COPIES qui renvoient vers ceux-là :
//    - « Se déconnecter » (feuille Plus) clique sur #boutonDeconnexionAdmin ;
//    - la pastille des onglets recopie #badgeMessagesAdmin automatiquement.
// Un identifiant ne peut exister qu'une fois dans une page, d'où ce petit détour.
//
// IMPORTANT : ce script doit s'exécuter AVANT admin.js / admin-messages.js / admin-l2.js
// (ils cherchent #boutonDeconnexionAdmin au chargement). Il suffit de le placer juste après
// la balise <nav> (voir plus haut). La garde d'accès admin (dans le <head>) n'est pas touchée.
//
// Sécurité : createElement et textContent uniquement, jamais innerHTML.
// =====================================================================
(function () {
    "use strict";

    const racine = document.getElementById("navAdmin");
    if (!racine) return;
    if (window.GLAdminNav) return;               // évite un double chargement

    // Même point de rupture que STYLES/navigation/admin-nav.css
    const mobile = window.matchMedia("(max-width: 768px)");

    // Les sections de l'administration (fichier : nom de la page, sans .html). Les autres classes
    // (admin-l3-gl-2026-2027.html) s'ouvrent depuis la liste du tableau de bord.
    const SECTIONS = [
        { fichier: "admin",          href: "admin.html",          icone: "fa-chart-simple",   texte: "Tableau de bord", court: "Tableau" },
        { fichier: "admin-messages", href: "admin-messages.html", icone: "fa-comments",       texte: "Messages",  court: "Messages", pastille: true },
        { fichier: "admin-l1",       href: "admin-l1.html",       icone: "fa-book-open",      texte: "Espace L1", court: "L1" },
        { fichier: "admin-l2",       href: "admin-l2.html",       icone: "fa-graduation-cap", texte: "Espace L2", court: "L2" }
    ];

    // Clé utilisée pour retenir « barre latérale repliée » d'une page à l'autre
    const CLE_REPLIE = "glhub-admin-menu-replie";

    // ---------- Petits outils ----------
    function creer(balise, classe, texte) {
        const element = document.createElement(balise);
        if (classe) element.className = classe;
        if (texte) element.textContent = texte;
        return element;
    }

    function icone(nom) {
        const i = document.createElement("i");
        i.className = "fa-solid " + nom;
        i.setAttribute("aria-hidden", "true");
        return i;
    }

    // "admin-messages.html" devient "admin-messages"
    const dernier = window.location.pathname.split("/").pop() || "admin";
    let page = dernier.replace(/\.html$/, "") || "admin";
    // Live Server ne lit pas vercel.json : 404.html ouvre admin-l2.html?classe=l3-gl-2026-2027
    const demandee = new URLSearchParams(window.location.search).get("classe");
    if (page === "admin-l2" && demandee && !/^l2-gl-/.test(demandee)) page = "admin-" + demandee;

    function estSectionCourante(section) {
        return section.fichier === page;
    }

    const classe = /^admin-([lm]\d)-([a-z]+)-\d{4}-\d{4}$/.exec(page);
    const sectionCourante = SECTIONS.find(estSectionCourante) || (classe
        ? { icone: "fa-graduation-cap", texte: "Espace " + classe[1].toUpperCase() + (classe[2] === "gl" ? "" : " " + classe[2].toUpperCase()) }
        : SECTIONS[0]);

    // =================================================================
    // 1. BARRE DU HAUT : titre de la section, cloche, thème
    // =================================================================
    // .nav-interieur et .nav-actions : la cloche (notifications-l2.js) cherche ces noms.
    const interieur = creer("div", "nav-interieur adm-haut-interieur");

    const titre = creer("p", "adm-titre");
    titre.append(icone(sectionCourante.icone), creer("span", null, sectionCourante.texte));

    const actions = creer("div", "nav-actions");

    const boutonTheme = creer("button", "theme-toggle");
    boutonTheme.type = "button";
    boutonTheme.id = "themeToggle";
    boutonTheme.setAttribute("aria-label", "Changer de thème");
    boutonTheme.appendChild(icone("fa-moon"));
    actions.appendChild(boutonTheme);

    interieur.append(titre, actions);
    racine.classList.add("nav-adm-haut");
    racine.setAttribute("aria-label", "Barre d'administration");
    racine.replaceChildren(interieur);

    // =================================================================
    // 2. BARRE LATÉRALE (ordinateur)
    // =================================================================
    const barre = creer("div", "adm-barre");
    barre.id = "admBarre";
    barre.setAttribute("role", "navigation");
    barre.setAttribute("aria-label", "Menu d'administration");

    const enteteBarre = creer("div", "adm-barre-entete");

    const logo = creer("a", "adm-logo");
    logo.href = "admin.html";
    logo.setAttribute("aria-label", "GL HUB Admin");
    logo.append(icone("fa-user-shield"), creer("span", "adm-texte", "GL HUB Admin"));

    const boutonReplier = creer("button", "adm-replier");
    boutonReplier.type = "button";
    boutonReplier.id = "admReplier";
    boutonReplier.setAttribute("aria-expanded", "true");
    boutonReplier.setAttribute("aria-controls", "admBarre");
    boutonReplier.setAttribute("aria-label", "Replier le menu");
    boutonReplier.appendChild(icone("fa-angles-left"));

    enteteBarre.append(logo, boutonReplier);

    // Fabrique une ligne de la barre latérale (lien ou bouton)
    function ligneBarre(balise, nomIcone, texte) {
        const li = creer("li");
        const element = creer(balise, "adm-lien");
        if (balise === "button") element.type = "button";
        element.title = texte;                     // petite bulle quand la barre est repliée
        element.append(icone(nomIcone), creer("span", "adm-texte", texte));
        li.appendChild(element);
        return { li: li, element: element };
    }

    const listeHaut = creer("ul", "adm-liste");

    SECTIONS.forEach(function (section) {
        const ligne = ligneBarre("a", section.icone, section.texte);
        ligne.element.href = section.href;
        if (estSectionCourante(section)) ligne.element.setAttribute("aria-current", "page");

        if (section.pastille) {
            // Cette pastille garde l'identifiant que les scripts admin utilisent.
            const pastille = creer("span", "badge-messages");
            pastille.id = "badgeMessagesAdmin";
            pastille.hidden = true;
            ligne.element.appendChild(pastille);
        }
        listeHaut.appendChild(ligne.li);
    });

    // Groupe du bas, séparé : Retour au site, Se déconnecter
    const listeBas = creer("ul", "adm-liste adm-liste-bas");

    const ligneRetour = ligneBarre("a", "fa-arrow-left", "Retour au site");
    ligneRetour.element.href = "index.html";

    const ligneSortie = ligneBarre("button", "fa-right-from-bracket", "Se déconnecter");
    ligneSortie.element.id = "boutonDeconnexionAdmin";

    listeBas.append(ligneRetour.li, ligneSortie.li);

    barre.append(enteteBarre, listeHaut, listeBas);

    // =================================================================
    // 3. BARRE D'ONGLETS DU BAS + FEUILLE « PLUS » (téléphone)
    // =================================================================
    const barreBas = creer("div", "adm-bas");
    barreBas.id = "admBas";
    barreBas.setAttribute("role", "navigation");
    barreBas.setAttribute("aria-label", "Navigation mobile");

    const listeOnglets = creer("ul");

    function onglet(balise, nomIcone, texte) {
        const li = creer("li");
        const element = creer(balise, "adm-onglet");
        if (balise === "button") element.type = "button";
        const visuel = creer("span", "adm-onglet-icone");
        visuel.appendChild(icone(nomIcone));
        element.append(visuel, creer("span", null, texte));
        li.appendChild(element);
        return { li: li, element: element, visuel: visuel };
    }

    let pastilleMobile = null;

    SECTIONS.forEach(function (section) {
        const o = onglet("a", section.icone, section.court);
        o.element.href = section.href;
        o.element.setAttribute("aria-label", section.texte);
        if (estSectionCourante(section)) o.element.setAttribute("aria-current", "page");

        if (section.pastille) {
            // Copie de la pastille de la barre latérale (pas d'identifiant : il est déjà pris).
            pastilleMobile = creer("span", "badge-messages adm-pastille-onglet");
            pastilleMobile.hidden = true;
            o.visuel.appendChild(pastilleMobile);
        }
        listeOnglets.appendChild(o.li);
    });

    const ongletPlus = onglet("button", "fa-ellipsis", "Plus");
    ongletPlus.element.id = "admPlus";
    ongletPlus.element.setAttribute("aria-haspopup", "dialog");
    ongletPlus.element.setAttribute("aria-expanded", "false");
    ongletPlus.element.setAttribute("aria-controls", "admFeuillePlus");
    listeOnglets.appendChild(ongletPlus.li);
    barreBas.appendChild(listeOnglets);

    // Fond assombri : la classe .voile existe déjà (auth.css)
    const voile = creer("div", "voile");
    voile.id = "admVoile";

    const feuille = creer("div", "adm-feuille");
    feuille.id = "admFeuillePlus";
    feuille.setAttribute("role", "dialog");
    feuille.setAttribute("aria-modal", "true");
    feuille.setAttribute("aria-labelledby", "admFeuillePlusTitre");
    feuille.hidden = true;

    const enteteFeuille = creer("div", "adm-feuille-entete");
    const titreFeuille = creer("h2", null, "Plus");
    titreFeuille.id = "admFeuillePlusTitre";
    const fermerFeuilleBouton = creer("button", "adm-rond");
    fermerFeuilleBouton.type = "button";
    fermerFeuilleBouton.setAttribute("aria-label", "Fermer");
    fermerFeuilleBouton.appendChild(icone("fa-xmark"));
    enteteFeuille.append(titreFeuille, fermerFeuilleBouton);

    // #menuPlus : pwa.js y ajoute « Installer l'application » quand c'est possible.
    const listePlus = creer("ul");
    listePlus.id = "menuPlus";

    function ligneFeuille(balise, nomIcone, texte) {
        const li = creer("li");
        const element = creer(balise);
        if (balise === "button") element.type = "button";
        element.append(icone(nomIcone), creer("span", null, texte));
        li.appendChild(element);
        listePlus.appendChild(li);
        return element;
    }

    const lienRetourMobile = ligneFeuille("a", "fa-arrow-left", "Retour au site");
    lienRetourMobile.href = "index.html";

    const lienProfilMobile = ligneFeuille("a", "fa-user", "Mon profil");
    lienProfilMobile.href = "profil.html";

    const boutonSortieMobile = ligneFeuille("button", "fa-right-from-bracket", "Se déconnecter");
    boutonSortieMobile.id = "boutonDeconnexionAdminMobile";

    const zoneListePlus = creer("div", "adm-feuille-liste");
    zoneListePlus.appendChild(listePlus);
    feuille.append(enteteFeuille, zoneListePlus);

    document.body.append(barre, barreBas, voile, feuille);
    document.body.classList.add("adm-actif");

    // =================================================================
    // 4. COMPORTEMENTS
    // =================================================================

    // ---------- Barre latérale repliable (état retenu d'une page à l'autre) ----------
    function lireEtatReplie() {
        try { return window.localStorage.getItem(CLE_REPLIE) === "1"; }
        catch (erreur) { return false; }            // stockage bloqué : on reste déplié
    }

    function ecrireEtatReplie(replie) {
        try { window.localStorage.setItem(CLE_REPLIE, replie ? "1" : "0"); }
        catch (erreur) { /* pas grave */ }
    }

    function appliquerReplie(replie) {
        document.body.classList.toggle("adm-replie", replie);
        boutonReplier.setAttribute("aria-expanded", replie ? "false" : "true");
        boutonReplier.setAttribute("aria-label", replie ? "Déplier le menu" : "Replier le menu");
    }

    appliquerReplie(lireEtatReplie());

    boutonReplier.addEventListener("click", function () {
        const replie = !document.body.classList.contains("adm-replie");
        appliquerReplie(replie);
        ecrireEtatReplie(replie);
    });

    // ---------- Pastille des onglets = copie de #badgeMessagesAdmin ----------
    const pastilleBarre = document.getElementById("badgeMessagesAdmin");

    function copierPastille() {
        if (!pastilleBarre || !pastilleMobile) return;
        pastilleMobile.textContent = pastilleBarre.textContent;
        pastilleMobile.hidden = pastilleBarre.hidden;
    }

    if (pastilleBarre && pastilleMobile) {
        new MutationObserver(copierPastille).observe(pastilleBarre, {
            attributes: true,
            attributeFilter: ["hidden"],
            childList: true,
            characterData: true,
            subtree: true
        });
        copierPastille();
    }

    // ---------- Se déconnecter (téléphone) : on réutilise le vrai bouton ----------
    // Ainsi le script de la page ET le nettoyage de la cloche (notifications-l2.js)
    // s'exécutent exactement comme sur ordinateur.
    boutonSortieMobile.addEventListener("click", function () {
        const vrai = document.getElementById("boutonDeconnexionAdmin");
        if (vrai) vrai.click();
    });

    // ---------- Feuille Plus ----------
    let delaiFermeture = null;
    let focusAvant = null;

    function feuilleOuverte() {
        return !feuille.hidden;
    }

    function ouvrirFeuille() {
        if (feuilleOuverte() || !mobile.matches) return;
        clearTimeout(delaiFermeture);
        focusAvant = document.activeElement;

        feuille.hidden = false;
        voile.classList.add("visible");
        document.body.classList.add("modale-ouverte");    // bloque le défilement derrière
        ongletPlus.element.setAttribute("aria-expanded", "true");

        // On attend une image : sinon l'animation de montée ne se joue pas
        requestAnimationFrame(function () { feuille.classList.add("ouverte"); });

        const premier = feuille.querySelector("a, button:not(.adm-rond)") || fermerFeuilleBouton;
        premier.focus();
    }

    function fermerFeuille(rendreLeFocus) {
        if (!feuilleOuverte()) return;
        feuille.classList.remove("ouverte");
        voile.classList.remove("visible");
        document.body.classList.remove("modale-ouverte");
        ongletPlus.element.setAttribute("aria-expanded", "false");

        delaiFermeture = setTimeout(function () { feuille.hidden = true; }, 300);

        if (rendreLeFocus !== false) {
            (focusAvant && document.contains(focusAvant) ? focusAvant : ongletPlus.element).focus();
        }
    }

    ongletPlus.element.addEventListener("click", function () {
        if (feuilleOuverte()) fermerFeuille(); else ouvrirFeuille();
    });
    fermerFeuilleBouton.addEventListener("click", function () { fermerFeuille(); });
    voile.addEventListener("click", function () { fermerFeuille(); });

    // Un tap sur une ligne de la feuille la ferme (le lien ou l'action se lance ensuite)
    feuille.addEventListener("click", function (evenement) {
        if (evenement.target.closest(".adm-feuille-liste a, .adm-feuille-liste button")) fermerFeuille(false);
    });

    function surChangementDeTaille() {
        if (!mobile.matches) {
            fermerFeuille(false);
            feuille.hidden = true;
        }
    }
    if (mobile.addEventListener) mobile.addEventListener("change", surChangementDeTaille);
    else if (mobile.addListener) mobile.addListener(surChangementDeTaille);   // anciens Safari

    // ---------- Clavier : Échap ferme la feuille, Tab reste dedans ----------
    document.addEventListener("keydown", function (evenement) {
        if (!feuilleOuverte()) return;

        if (evenement.key === "Escape") {
            fermerFeuille();
            return;
        }

        if (evenement.key === "Tab") {
            const focusables = Array.prototype.slice.call(feuille.querySelectorAll("a[href], button:not([disabled])"));
            if (!focusables.length) return;
            const premier = focusables[0];
            const dernierEl = focusables[focusables.length - 1];
            if (evenement.shiftKey && document.activeElement === premier) {
                evenement.preventDefault();
                dernierEl.focus();
            } else if (!evenement.shiftKey && document.activeElement === dernierEl) {
                evenement.preventDefault();
                premier.focus();
            }
        }
    });

    window.GLAdminNav = Object.freeze({
        fermerFeuille: function () { fermerFeuille(false); }
    });
})();

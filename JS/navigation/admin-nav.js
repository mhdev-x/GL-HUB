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
//    seules) avec Tableau de bord, Messages (pastille) et Classes (une liste par niveau,
//    puis par filière, lue en base), puis, séparés en bas, « Retour au site » et
//    « Se déconnecter » ;
//    et en haut : le titre de la section, la cloche et le bouton de thème ;
//  - téléphone : barre fine en haut + barre d'onglets fixe en bas
//    (Tableau, Messages avec pastille, Classes, Plus). « Classes » et « Plus » ouvrent une
//    feuille : les classes par niveau, ou Retour au site, Mon profil, Se déconnecter.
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

    // Les pages de l'administration (fichier : nom de la page, sans .html).
    // Les classes ne sont pas écrites ici : elles viennent de la base (voir « Classes »).
    const SECTIONS = [
        { fichier: "admin",          href: "admin.html",          icone: "fa-chart-simple",   texte: "Tableau de bord", court: "Tableau" },
        { fichier: "admin-messages", href: "admin-messages.html", icone: "fa-comments",       texte: "Messages",  court: "Messages", pastille: true }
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
    const page = dernier.replace(/\.html$/, "") || "admin";

    function estSectionCourante(section) {
        return section.fichier === page;
    }

    // ---------- Les classes ----------
    // Une ligne de la base ({ slug: "l3-gl-2026-2027", nom: "Licence 3 Génie Logiciel" }) donne
    // son niveau, sa filière, son nom court (« L3 », « L1 RT ») et sa page d'administration.
    function lireClasse(ligne) {
        const m = /^([lm]\d)-([a-z]+)-(\d{4}-\d{4})$/.exec((ligne && ligne.slug) || "");
        if (!m || !ligne.nom) return null;
        const filiere = ligne.nom.replace(/^(Licence|Master) \d /, "");
        const gl = m[2] === "gl";
        return {
            id: ligne.id,
            slug: ligne.slug,
            sigle: m[2],
            annee: m[3],
            filiere: filiere,
            niveauLong: (m[1][0] === "l" ? "Licence " : "Master ") + m[1][1],
            libelle: m[1].toUpperCase() + " " + filiere,
            court: m[1].toUpperCase() + (gl ? "" : " " + m[2].toUpperCase()),
            page: gl && /^l[12]$/.test(m[1]) ? "admin-" + m[1] + ".html?classe=" + ligne.slug : "admin-" + ligne.slug + ".html"
        };
    }

    // L'année en cours, par niveau puis par filière (Génie Logiciel d'abord), puis les archives.
    // Chaque classe reçoit « archive » et « groupe », le titre sous lequel on la range.
    function classer(lignes) {
        const classes = lignes.map(lireClasse).filter(Boolean);
        const enCours = classes.map(function (c) { return c.annee; }).sort().pop();
        classes.forEach(function (c) {
            c.archive = c.annee !== enCours;
            c.groupe = c.archive ? "Anciennes promotions" : c.niveauLong;
        });
        return classes.sort(function (a, b) {
            return b.annee.localeCompare(a.annee) || a.niveauLong.localeCompare(b.niveauLong)
                || (b.sigle === "gl") - (a.sigle === "gl") || a.filiere.localeCompare(b.filiere);
        });
    }

    // Classe affichée : admin-l3-gl-2026-2027.html, admin-l1.html?classe=..., ou admin-l1.html
    // (la plus récente du niveau). Vide sur les autres pages.
    const surUneClasse = /^admin-[lm]\d/.test(page);
    const slugDemande = (/^admin-([lm]\d-[a-z]+-\d{4}-\d{4})$/.exec(page) || [])[1]
        || new URLSearchParams(window.location.search).get("classe");
    function estClasseCourante(classe, classes) {
        if (!surUneClasse) return false;
        if (slugDemande) return classe.slug === slugDemande;
        return classe === classes.find(function (c) { return c.slug.startsWith(page.slice(6) + "-gl-"); });
    }

    // Même liste retenue que sur le site (classes-nav.js) : la barre s'affiche sans attendre la base
    const CLE_CLASSES = "glhubClasses";
    function lireClassesRetenues() {
        try {
            const lignes = JSON.parse(window.localStorage.getItem(CLE_CLASSES));
            return Array.isArray(lignes) ? lignes : [];
        } catch (erreur) { return []; }
    }

    const sectionCourante = SECTIONS.find(estSectionCourante)
        || (surUneClasse ? { icone: "fa-people-group", texte: "Classe" } : SECTIONS[0]);

    // =================================================================
    // 1. BARRE DU HAUT : titre de la section, cloche, thème
    // =================================================================
    // .nav-interieur et .nav-actions : la cloche (notifications-l2.js) cherche ces noms.
    const interieur = creer("div", "nav-interieur adm-haut-interieur");

    const titre = creer("p", "adm-titre");
    const texteTitre = creer("span", null, sectionCourante.texte);
    titre.append(icone(sectionCourante.icone), texteTitre);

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

    // Classes : un bouton, et la liste par niveau dépliée dessous (remplie par afficherClasses)
    const ligneClasses = ligneBarre("button", "fa-people-group", "Classes");
    const chevron = icone("fa-chevron-down");
    chevron.classList.add("adm-chevron");
    ligneClasses.element.appendChild(chevron);
    const panneauClasses = creer("div", "adm-classes");
    panneauClasses.id = "admClasses";
    ligneClasses.element.setAttribute("aria-controls", "admClasses");
    ligneClasses.li.appendChild(panneauClasses);
    listeHaut.appendChild(ligneClasses.li);

    function deplierClasses(ouvert) {
        panneauClasses.hidden = !ouvert;
        ligneClasses.element.setAttribute("aria-expanded", String(ouvert));
    }
    deplierClasses(true);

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

    function ongletFeuille(nomIcone, texte, id) {
        const o = onglet("button", nomIcone, texte);
        o.element.id = id;
        o.element.setAttribute("aria-haspopup", "dialog");
        o.element.setAttribute("aria-expanded", "false");
        o.element.setAttribute("aria-controls", "admFeuillePlus");
        listeOnglets.appendChild(o.li);
        return o.element;
    }
    const ongletClasses = ongletFeuille("fa-people-group", "Classes", "admClassesMobile");
    if (surUneClasse) ongletClasses.setAttribute("aria-current", "page");
    const ongletPlus = ongletFeuille("fa-ellipsis", "Plus", "admPlus");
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
    const feuilleClasses = creer("div");
    zoneListePlus.append(listePlus, feuilleClasses);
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

    // ---------- Classes : par niveau, puis par filière (barre latérale et feuille du téléphone) ----------
    // admin.js l'appelle aussi après avoir ajouté ou supprimé une classe.
    function afficherClasses(lignes) {
        const classes = classer(lignes);

        function construire() {
            const blocs = [];
            classes.forEach(function (classe) {
                let bloc = blocs[blocs.length - 1];
                if (!bloc || bloc.groupe !== classe.groupe) {
                    bloc = { groupe: classe.groupe, liste: creer("ul") };
                    bloc.liste.setAttribute("aria-label", classe.groupe);
                    blocs.push(bloc);
                }
                const lien = creer("a", "adm-classe");
                lien.href = classe.page;
                lien.append(creer("span", null, classe.archive ? classe.libelle : classe.filiere),
                    creer("span", "adm-classe-annee", classe.annee));
                if (estClasseCourante(classe, classes)) lien.setAttribute("aria-current", "page");
                const li = creer("li");
                li.appendChild(lien);
                bloc.liste.appendChild(li);
            });
            if (!blocs.length) return [creer("p", "adm-niveau", "Aucune classe")];
            return blocs.flatMap(function (bloc) { return [creer("p", "adm-niveau", bloc.groupe), bloc.liste]; });
        }

        panneauClasses.replaceChildren.apply(panneauClasses, construire());
        feuilleClasses.replaceChildren.apply(feuilleClasses, construire());

        const courante = classes.find(function (c) { return estClasseCourante(c, classes); });
        if (courante) texteTitre.textContent = courante.niveauLong + ", " + courante.filiere;
    }

    function actualiserClasses(lignes) {
        afficherClasses(lignes);
        try {
            window.localStorage.setItem(CLE_CLASSES, JSON.stringify(lignes.map(function (l) { return { slug: l.slug, nom: l.nom }; })));
        } catch (erreur) { /* pas grave : la base sera relue à la prochaine page */ }
    }

    afficherClasses(lireClassesRetenues());
    supabaseClient.from("classes").select("slug, nom").then(function (reponse) {
        if (reponse.error) console.warn("[GL HUB] Classes : lecture de la table impossible.", reponse.error);
        else actualiserClasses(reponse.data);
    });

    ligneClasses.element.addEventListener("click", function () {
        // Barre repliée en icônes : on l'ouvre d'abord, sinon la liste serait illisible
        if (document.body.classList.contains("adm-replie")) {
            appliquerReplie(false);
            ecrireEtatReplie(false);
            deplierClasses(true);
        } else {
            deplierClasses(panneauClasses.hidden);
        }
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

    // ---------- Feuille du bas : « Classes » ou « Plus » ----------
    let ongletOuvert = ongletPlus;
    let delaiFermeture = null;
    let focusAvant = null;

    function feuilleOuverte() {
        return !feuille.hidden;
    }

    function ouvrirFeuille(bouton) {
        if (feuilleOuverte() || !mobile.matches) return;
        clearTimeout(delaiFermeture);
        ongletOuvert = bouton;
        titreFeuille.textContent = bouton === ongletClasses ? "Classes" : "Plus";
        listePlus.hidden = bouton === ongletClasses;
        feuilleClasses.hidden = bouton !== ongletClasses;
        focusAvant = document.activeElement;

        feuille.hidden = false;
        voile.classList.add("visible");
        document.body.classList.add("modale-ouverte");    // bloque le défilement derrière
        bouton.setAttribute("aria-expanded", "true");

        // On attend une image : sinon l'animation de montée ne se joue pas
        requestAnimationFrame(function () { feuille.classList.add("ouverte"); });

        const premier = (bouton === ongletClasses ? feuilleClasses : listePlus).querySelector("a, button") || fermerFeuilleBouton;
        premier.focus();
    }

    function fermerFeuille(rendreLeFocus) {
        if (!feuilleOuverte()) return;
        feuille.classList.remove("ouverte");
        voile.classList.remove("visible");
        document.body.classList.remove("modale-ouverte");
        ongletOuvert.setAttribute("aria-expanded", "false");

        delaiFermeture = setTimeout(function () { feuille.hidden = true; }, 300);

        if (rendreLeFocus !== false) {
            (focusAvant && document.contains(focusAvant) ? focusAvant : ongletOuvert).focus();
        }
    }

    [ongletClasses, ongletPlus].forEach(function (bouton) {
        bouton.addEventListener("click", function () {
            if (feuilleOuverte()) fermerFeuille(); else ouvrirFeuille(bouton);
        });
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
            const focusables = Array.prototype.slice.call(feuille.querySelectorAll("a[href], button:not([disabled])"))
                .filter(function (e) { return e.offsetParent !== null; });      // pas ceux de l'autre liste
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
        fermerFeuille: function () { fermerFeuille(false); },
        classer: classer,
        actualiserClasses: actualiserClasses
    });
})();

// =====================================================================
// GL HUB : barre de navigation ÉTUDIANT (ordinateur + téléphone)
//
// Ce fichier construit TOUTE la navigation à la place du gros bloc <nav>
// qui était recopié dans chaque page. Dans chaque page, il ne reste que :
//
//     <nav id="navPrincipale" class="nav-gl" aria-label="Navigation principale"></nav>
//     <script src="JS/navigation/nav-etudiant.js"></script>
//
// Ce que le script fabrique :
//  1. en haut : la cloche, le bouton de thème, et un bouton qui rouvre la barre latérale ;
//  2. à gauche, la barre latérale : logo, recherche, menu et compte
//     (bouton « Se connecter » ou avatar avec son petit menu) ;
//     - étudiant connecté : Ma journée, Infos, Semaine, Matières, Classes ;
//     - visiteur : Accueil, Classes, À propos, Contact ;
//     Grand écran : elle pousse la page, et son état (affichée ou cachée) est retenu.
//     Petit écran : elle est cachée et glisse par-dessus la page ;
//  3. en bas, sur téléphone seulement : des raccourcis qui ne sont pas dans la barre latérale
//     (Devoirs, Examens, le robot de l'assistant, Cours et TD ; pour un visiteur :
//     cours gratuits et connexion).
//
// Ce que ce fichier NE fait PAS (il le laisse aux autres fichiers) :
//  - auth.js          : connexion, avatar (initiales), pastille de messages ;
//  - classes-nav.js   : liste des classes ;
//  - notifications-l2.js : la cloche (elle s'insère toute seule dans .nav-actions) ;
//  - theme.js         : l'icône et le fonctionnement du bouton de thème.
//
// IMPORTANT : ce script doit s'exécuter AVANT auth.js et classes-nav.js, car
// ceux-ci cherchent les éléments (#zoneAuthNav, #declencheurClasses...) créés ici.
// Il suffit de le placer juste après la balise <nav> (voir ci-dessus).
//
// Sécurité : on utilise createElement et textContent (jamais innerHTML avec
// des données). La vraie protection des données reste côté Supabase (RLS).
// =====================================================================
(function () {
    "use strict";

    const racine = document.getElementById("navPrincipale");
    if (!racine) return;                       // page sans barre : rien à faire
    if (window.GLNav) return;                  // évite un double chargement

    // ---------- Réglages ----------
    // Au-dessous de cette largeur, la barre latérale passe par-dessus la page (même valeur dans nav.css).
    const tiroir = window.matchMedia("(max-width: 1100px)");
    const CLE_COTE = "glhub-menu-cache";        // « 1 » : barre latérale cachée sur grand écran

    // Pages qui appartiennent à la « zone Classes » : le bouton Classes est alors mis en valeur.
    const PAGES_ZONE_CLASSES = [
        "acces-l2", "espace-l2", "responsable-l2", "emploi-du-temps-l2", "gestion-classe",
        "l1-2025-2026", "langageC", "systemedExploitation", "technologieWeb", "basedeDonnees", "algo"
    ];

    // Entrées de l'étudiant connecté. « pages » : celles où l'entrée est mise en valeur.
    // Les liens mènent à SA classe : classes-nav.js les complète (GLNav.lierClasse).
    const ENTREES_ETUDIANT = [
        { page: "index.html", texte: "Ma journée", icone: "fa-sun", pages: ["index"] },
        { page: "infos.html", texte: "Infos", icone: "fa-bullhorn", pages: ["infos", "annoncer"] },
        { page: "emploi-du-temps-l2.html", texte: "Semaine", icone: "fa-calendar-days", pages: ["emploi-du-temps-l2"] },
        { page: "espace-l2.html", texte: "Matières", icone: "fa-folder-open", pages: ["espace-l2", "responsable-l2", "fiches-l2"] }
    ];

    // Raccourcis du bas (téléphone). « suite » choisit le filtre de la page ; le robot est au milieu.
    const RACCOURCIS = [
        { page: "infos.html", suite: "#devoirs", texte: "Devoirs", icone: "fa-file-pen" },
        { page: "infos.html", suite: "#examens", texte: "Examens", icone: "fa-stopwatch" },
        { page: "espace-l2.html", suite: "?assistant=1", texte: "Question", icone: "fa-robot" },
        { page: "espace-l2.html", suite: "#cours", texte: "Cours", icone: "fa-book-open" },
        { page: "espace-l2.html", suite: "#td", texte: "TD", icone: "fa-pencil" }
    ];

    // Une session est-elle gardée sur cet appareil ? (évite d'afficher un instant le mauvais menu)
    function sessionProbable() {
        try {
            return Object.keys(localStorage).some(function (cle) { return /^sb-.+-auth-token$/.test(cle); });
        } catch (_) {
            return false;                      // stockage bloqué
        }
    }

    // ---------- Petits outils ----------
    // Fabrique un élément : creer("div", "classe1 classe2", "texte")
    function creer(balise, classe, texte) {
        const element = document.createElement(balise);
        if (classe) element.className = classe;
        if (texte) element.textContent = texte;
        return element;
    }

    // Fabrique une icône Font Awesome : icone("fa-house")
    function icone(nom, famille) {
        const i = document.createElement("i");
        i.className = (famille || "fa-solid") + " " + nom;
        i.setAttribute("aria-hidden", "true");
        return i;
    }

    // Nom de la page sans le .html : "contact.html" devient "contact", "/" devient "index"
    function nomPage() {
        const dernier = window.location.pathname.split("/").pop() || "index";
        return pageReelle(dernier).replace(/\.html$/, "") || "index";
    }

    // Adresses par classe : « espace-l1-gl-2026-2027.html » est servie par la page espace-l2.html
    // (règles « rewrites » de vercel.json). Donne le nom du vrai fichier, ou le nom reçu.
    function pageReelle(nom) {
        const m = /^(acces|espace|responsable|emploi-du-temps|gestion-classe|infos|annoncer)-[a-z0-9-]+-\d{4}-\d{4}\.html$/.exec(nom);
        if (!m) return nom;
        return m[1] + (/^(acces|espace|responsable|emploi-du-temps)$/.test(m[1]) ? "-l2" : "") + ".html";
    }

    const page = nomPage();
    const surZoneClasses = PAGES_ZONE_CLASSES.indexOf(page) !== -1;

    // Fabrique un lien de menu : texte + icône, avec aria-current si c'est la page courante
    function fabriquerLien(href, nomIcone, texte, classe) {
        const lien = creer("a", classe || "");
        lien.href = href;
        lien.append(icone(nomIcone), document.createTextNode(texte));
        if (href.replace(/\.html$/, "") === page) {
            lien.setAttribute("aria-current", "page");
        }
        return lien;
    }

    // =================================================================
    // 1. BARRE DU HAUT
    // =================================================================
    racine.classList.add("nav-gl");
    racine.setAttribute("aria-label", "Menu, notifications et thème");

    // .nav-interieur : la cloche (notifications-l2.js) cherche ce nom, ne le renomme pas.
    const interieur = creer("div", "nav-interieur nav-gl-interieur");

    // Bouton qui ouvre la barre latérale (caché quand elle est affichée sur grand écran)
    const boutonMenu = creer("button", "nav-gl-rond nav-gl-ouvrir");
    boutonMenu.type = "button";
    boutonMenu.id = "boutonMenu";
    boutonMenu.title = "Afficher le menu";
    boutonMenu.setAttribute("aria-label", "Afficher le menu");
    boutonMenu.setAttribute("aria-controls", "navCote");
    boutonMenu.appendChild(icone("fa-bars"));

    // =================================================================
    // 2. BARRE LATÉRALE
    // =================================================================
    const cote = creer("nav", "nav-gl-cote");
    cote.id = "navCote";
    cote.setAttribute("aria-label", "Navigation principale");

    // ----- Logo et bouton qui cache la barre -----
    const logo = creer("a", "nav-logo nav-gl-logo");
    logo.href = "index.html";
    logo.append(icone("fa-user-graduate"), document.createTextNode("GL HUB"));

    const boutonCacher = creer("button", "nav-gl-cacher");
    boutonCacher.type = "button";
    boutonCacher.title = "Cacher le menu";
    boutonCacher.setAttribute("aria-label", "Cacher le menu");
    boutonCacher.setAttribute("aria-controls", "navCote");
    boutonCacher.appendChild(icone("fa-angles-left"));

    const enteteCote = creer("div", "nav-gl-cote-entete");
    enteteCote.append(logo, boutonCacher);

    // ----- Menu -----
    // On garde la classe "menu" : pwa.js y place le bouton « Installer l'application ».
    const menu = creer("ul", "menu nav-gl-menu");

    // Chaque ligne du menu et de la barre du bas est pour l'étudiant connecté, pour le visiteur,
    // ou pour les deux (sans data-pour). afficherPour() montre les bonnes.
    function fabriquerEntree(entree) {
        const li = creer("li");
        li.dataset.pour = "etudiant";
        const lien = creer("a");
        lien.href = entree.page;
        if (entree.page !== "index.html") lien.dataset.pageClasse = entree.page;
        lien.append(icone(entree.icone), document.createTextNode(entree.texte));
        if (entree.pages.indexOf(page) !== -1) lien.setAttribute("aria-current", "page");
        li.appendChild(lien);
        return li;
    }

    const itemAccueil = creer("li");
    itemAccueil.dataset.pour = "visiteur";
    itemAccueil.appendChild(fabriquerLien("index.html", "fa-house", "Accueil"));

    // Classes : bouton + liste qui se déplie dessous (remplie par classes-nav.js)
    const itemClasses = creer("li", "menu-classes");

    const declencheur = creer("button", "nav-gl-lien menu-classes-declencheur");
    declencheur.type = "button";
    declencheur.id = "declencheurClasses";
    declencheur.setAttribute("aria-haspopup", "true");
    declencheur.setAttribute("aria-expanded", "false");
    declencheur.setAttribute("aria-controls", "sousMenuClasses");
    declencheur.append(
        icone("fa-people-group"),
        document.createTextNode("Classes"),
        (function () { const c = icone("fa-chevron-down"); c.classList.add("icone-chevron"); return c; })()
    );
    if (surZoneClasses) declencheur.setAttribute("aria-current", "true");

    const panneauClasses = creer("div", "nav-gl-panneau");
    panneauClasses.id = "sousMenuClasses";
    panneauClasses.setAttribute("aria-label", "Classes");
    panneauClasses.hidden = true;

    itemClasses.append(declencheur, panneauClasses);

    // Pour tout le monde, sur tous les écrans
    const itemContact = creer("li");
    itemContact.appendChild(fabriquerLien("contact.html", "fa-envelope", "Contact"));

    const itemApropos = creer("li");
    itemApropos.appendChild(fabriquerLien("apropos.html", "fa-circle-info", "À propos"));

    // Caché tant que classes-nav.js n'a pas vérifié que la personne est acceptée dans une classe
    const itemDon = creer("li");
    itemDon.hidden = true;
    itemDon.dataset.pourMembres = "";
    itemDon.appendChild(fabriquerLien("don.html", "fa-mug-hot", "Offre-moi un café"));

    menu.append(itemAccueil);
    ENTREES_ETUDIANT.forEach(function (entree) { menu.appendChild(fabriquerEntree(entree)); });
    menu.append(itemClasses, itemApropos, itemContact, itemDon);

    // ----- Recherche -----
    // On garde #rechercheCours et #resultatsRecherche : auth.js s'en sert pour lancer la recherche.
    const recherche = creer("div", "nav-gl-recherche");

    const formRecherche = creer("form", "barre-recherche nav-gl-champ");
    formRecherche.id = "formRecherche";
    formRecherche.setAttribute("role", "search");
    formRecherche.setAttribute("autocomplete", "off");
    formRecherche.addEventListener("submit", function (e) { e.preventDefault(); });

    const champ = creer("input");
    champ.type = "text";
    champ.name = "q";
    champ.id = "rechercheCours";
    champ.placeholder = "Rechercher un cours...";
    champ.setAttribute("autocomplete", "off");
    champ.setAttribute("aria-label", "Rechercher un cours");

    formRecherche.append(icone("fa-magnifying-glass"), champ);

    const resultats = creer("div", "resultats-recherche");
    resultats.id = "resultatsRecherche";

    recherche.append(formRecherche, resultats);

    // ----- En haut à droite : cloche + thème -----
    // La cloche est ajoutée AU DÉBUT de .nav-actions par notifications-l2.js
    // (seulement pour les personnes concernées).
    const actions = creer("div", "nav-actions");

    const boutonTheme = creer("button", "theme-toggle");
    boutonTheme.type = "button";
    boutonTheme.id = "themeToggle";
    boutonTheme.setAttribute("aria-label", "Changer de thème");
    boutonTheme.appendChild(icone("fa-moon"));

    // ----- Bas de la barre latérale : le compte -----
    // #zoneAuthNav : auth.js affiche soit « Se connecter », soit l'avatar.
    const zoneAuth = creer("div", "nav-gl-auth");
    zoneAuth.id = "zoneAuthNav";

    // État déconnecté : un seul bouton
    const boutonAuth = creer("button", "nav-gl-connexion");
    boutonAuth.type = "button";
    boutonAuth.id = "boutonAuth";
    boutonAuth.hidden = sessionProbable();       // auth.js le remontre si la session a expiré
    boutonAuth.append(icone("fa-user"), document.createTextNode("Se connecter"));

    // État connecté : initiales, nom et e-mail + petit menu qui s'ouvre au-dessus
    const compte = creer("div", "nav-gl-compte");
    compte.id = "compteNav";
    compte.hidden = true;

    const boutonAvatar = creer("button", "nav-gl-avatar");
    boutonAvatar.type = "button";
    boutonAvatar.id = "boutonAvatar";
    boutonAvatar.setAttribute("aria-haspopup", "menu");
    boutonAvatar.setAttribute("aria-expanded", "false");
    boutonAvatar.setAttribute("aria-controls", "menuAvatar");
    boutonAvatar.setAttribute("aria-label", "Menu du compte");
    const initiales = creer("span", "nav-gl-initiales");
    initiales.id = "initialesAvatar";
    initiales.setAttribute("aria-hidden", "true");

    const menuAvatar = creer("ul", "nav-gl-menu-avatar");
    menuAvatar.id = "menuAvatar";
    menuAvatar.setAttribute("role", "menu");
    menuAvatar.hidden = true;

    // Nom et e-mail (remplis par auth.js avec textContent)
    const identite = creer("span", "nav-gl-identite");
    const nomAvatar = creer("strong");
    nomAvatar.id = "nomAvatar";
    const emailAvatar = creer("span");
    emailAvatar.id = "emailAvatar";
    identite.append(nomAvatar, emailAvatar);
    boutonAvatar.append(initiales, identite, icone("fa-chevron-up"));

    // Fabrique une ligne du menu de l'avatar (lien ou bouton)
    function ligneMenu(balise, nomIcone, texte, id) {
        const li = creer("li");
        li.setAttribute("role", "none");
        const element = creer(balise);
        if (balise === "button") element.type = "button";
        if (id) element.id = id;
        element.setAttribute("role", "menuitem");
        element.append(icone(nomIcone), document.createTextNode(texte));
        li.appendChild(element);
        return { li: li, element: element };
    }

    const ligneProfil = ligneMenu("a", "fa-user", "Mon profil", "lienProfil");
    ligneProfil.element.href = "profil.html";

    const ligneMessagerie = ligneMenu("a", "fa-comments", "Contacter l'administrateur", "lienMessagerie");
    ligneMessagerie.element.href = "profil.html#messagerie";
    ligneMessagerie.li.id = "itemMessagerie";

    const ligneAdmin = ligneMenu("a", "fa-shield-halved", "Admin", "lienAdmin");
    ligneAdmin.element.href = "admin.html";
    ligneAdmin.li.id = "itemAdmin";
    ligneAdmin.li.hidden = true;                 // visible seulement pour un admin (auth.js)

    const ligneSortie = ligneMenu("button", "fa-right-from-bracket", "Se déconnecter", "boutonDeconnexion");

    menuAvatar.append(ligneProfil.li, ligneMessagerie.li, ligneAdmin.li, ligneSortie.li);
    compte.append(boutonAvatar, menuAvatar);
    zoneAuth.append(boutonAuth, compte);

    actions.append(boutonTheme);
    interieur.append(boutonMenu, actions);
    racine.replaceChildren(interieur);

    // Seule cette partie défile : le logo et le compte restent visibles
    const milieu = creer("div", "nav-gl-cote-milieu");
    milieu.append(recherche, menu);
    cote.append(enteteCote, milieu, zoneAuth);
    racine.after(cote);

    // Avant le premier affichage : la barre est là, sauf sur petit écran ou si on l'a cachée
    function coteCacheRetenu() {
        try { return localStorage.getItem(CLE_COTE) === "1"; } catch (_) { return false; }
    }
    document.body.classList.toggle("cote-ouvert", !tiroir.matches && !coteCacheRetenu());

    // =================================================================
    // 3. RACCOURCIS DU BAS (téléphone)
    // =================================================================
    const barreBas = creer("nav", "nav-gl-bas");
    barreBas.id = "navBas";
    barreBas.setAttribute("aria-label", "Raccourcis");

    const listeOnglets = creer("ul");

    function fabriquerOnglet(balise, nomIcone, texte, pour) {
        const li = creer("li");
        li.dataset.pour = pour;
        const element = creer(balise, "nav-gl-onglet");
        if (balise === "button") element.type = "button";
        element.append(icone(nomIcone), creer("span", null, texte));
        li.appendChild(element);
        listeOnglets.appendChild(li);
        return element;
    }

    // Visiteur : les raccourcis de classe ne lui servent pas encore
    const ongletGratuit = fabriquerOnglet("a", "fa-book-open", "Cours gratuits", "visiteur");
    ongletGratuit.href = "l1-2025-2026.html";
    if (page === "l1-2025-2026") ongletGratuit.setAttribute("aria-current", "page");
    fabriquerOnglet("button", "fa-user", "Se connecter", "visiteur").addEventListener("click", function () {
        if (window.ouvrirModaleAuth) window.ouvrirModaleAuth();
    });

    RACCOURCIS.forEach(function (raccourci) {
        const lien = fabriquerOnglet("a", raccourci.icone, raccourci.texte, "etudiant");
        lien.dataset.pageClasse = raccourci.page;
        lien.dataset.suite = raccourci.suite;
        lien.href = raccourci.page + raccourci.suite;
        if (raccourci.icone === "fa-robot") {
            lien.classList.add("nav-gl-robot");
            lien.title = "Poser une question";
            lien.setAttribute("aria-label", "Poser une question");
            lien.addEventListener("click", ouvrirAssistant);
        }
    });
    barreBas.appendChild(listeOnglets);

    // L'assistant s'ouvre sur place si la page l'a (assistant.js), sinon dans l'espace de la classe
    function ouvrirAssistant(evenement) {
        if (window.GLAssistant) {
            evenement.preventDefault();
            window.GLAssistant.ouvrir();
        } else if (page === "espace-l2" && window.GLAnnonces) {
            evenement.preventDefault();
            window.GLAnnonces.prevenir("L'assistant ne répond pas pour l'instant. Réessaie dans un moment.", "fa-solid fa-triangle-exclamation");
        }
    }

    // Raccourci mis en valeur : celui du filtre affiché (les pages rappellent GLNav.marquerRaccourci)
    function marquerRaccourci() {
        listeOnglets.querySelectorAll("[data-suite]").forEach(function (lien) {
            const ici = lien.dataset.pageClasse === page + ".html" && lien.dataset.suite === window.location.hash;
            if (ici) lien.setAttribute("aria-current", "page"); else lien.removeAttribute("aria-current");
        });
    }
    marquerRaccourci();
    window.addEventListener("hashchange", marquerRaccourci);

    // Fond assombri derrière la barre latérale, sur petit écran : la classe .voile existe déjà (auth.css)
    const voileMenu = creer("div", "voile");
    voileMenu.id = "voileMenu";

    document.body.append(barreBas, voileMenu);
    document.body.classList.add("nav-gl-bas-actif");   // sert au padding-bas (nav.css)

    // =================================================================
    // 4. COMPORTEMENTS
    // =================================================================

    // ---------- Barre latérale ----------
    function coteOuvert() {
        return document.body.classList.contains("cote-ouvert");
    }

    function afficherCote(ouvert) {
        document.body.classList.toggle("cote-ouvert", ouvert);
        voileMenu.classList.toggle("visible", ouvert && tiroir.matches);
        if (!ouvert) { fermerMenuAvatar(false); resultats.classList.remove("visible"); }
    }

    function ouvrirCote() {
        afficherCote(true);
        if (!tiroir.matches) retenirCote(false);
        boutonCacher.focus();
    }

    function cacherCote() {
        afficherCote(false);
        if (!tiroir.matches) retenirCote(true);
        boutonMenu.focus();
    }

    function retenirCote(cache) {
        try { localStorage.setItem(CLE_COTE, cache ? "1" : "0"); } catch (_) { /* stockage bloqué */ }
    }

    boutonMenu.addEventListener("click", ouvrirCote);
    boutonCacher.addEventListener("click", cacherCote);
    voileMenu.addEventListener("click", cacherCote);

    // Passage d'un petit à un grand écran, ou l'inverse
    tiroir.addEventListener("change", function () { afficherCote(!tiroir.matches && !coteCacheRetenu()); });

    // Petit écran : la barre se referme dès qu'on a choisi quelque chose
    cote.addEventListener("click", function (evenement) {
        if (tiroir.matches && evenement.target.closest("a, #boutonAuth, #boutonDeconnexion, #pwaInstaller")) {
            afficherCote(false);
        }
    });

    // ---------- Recherche ----------
    function ouvrirRecherche() {
        if (!coteOuvert()) ouvrirCote();
        champ.focus();
    }

    // ---------- Menu de l'avatar ----------
    function menuAvatarOuvert() {
        return !menuAvatar.hidden;
    }

    function ouvrirMenuAvatar(auClavier) {
        menuAvatar.hidden = false;
        boutonAvatar.setAttribute("aria-expanded", "true");
        if (auClavier) {
            const premier = menuAvatar.querySelector('[role="menuitem"]:not([hidden])');
            if (premier) premier.focus();
        }
    }

    function fermerMenuAvatar(rendreLeFocus) {
        if (menuAvatar.hidden) return;
        menuAvatar.hidden = true;
        boutonAvatar.setAttribute("aria-expanded", "false");
        if (rendreLeFocus) boutonAvatar.focus();
    }

    // ---------- Clics : un seul écouteur pour tout ce qui est reconstruit par d'autres scripts ----------
    document.addEventListener("click", function (evenement) {
        const cible = evenement.target;

        // Avatar : ouvrir / fermer son menu (auth.js remplit son contenu, pas besoin de réattacher)
        if (cible.closest("#boutonAvatar")) {
            if (menuAvatarOuvert()) fermerMenuAvatar(false);
            else ouvrirMenuAvatar(evenement.detail === 0);   // detail 0 = ouverture au clavier
            return;
        }
        if (menuAvatarOuvert()) {
            // Clic dans le menu sur un lien ou un bouton, ou clic en dehors : on ferme
            if (cible.closest("#menuAvatar a, #menuAvatar button") || !cible.closest("#menuAvatar")) {
                fermerMenuAvatar(false);
            }
        }
    });

    // ---------- Clavier ----------
    document.addEventListener("keydown", function (evenement) {
        const touche = evenement.key;

        if (touche === "Escape") {
            if (menuAvatarOuvert()) { fermerMenuAvatar(true); return; }
            if (tiroir.matches && coteOuvert()) cacherCote();
            return;
        }

        // Flèches haut / bas dans le menu de l'avatar
        if ((touche === "ArrowDown" || touche === "ArrowUp") && menuAvatar.contains(document.activeElement)) {
            evenement.preventDefault();
            const lignes = Array.prototype.slice.call(menuAvatar.querySelectorAll('[role="menuitem"]'))
                .filter(function (el) { return !el.closest("[hidden]"); });
            const index = lignes.indexOf(document.activeElement);
            const suivant = touche === "ArrowDown" ? index + 1 : index - 1;
            if (lignes.length) lignes[(suivant + lignes.length) % lignes.length].focus();
            return;
        }
        if (touche === "ArrowDown" && document.activeElement === boutonAvatar && menuAvatarOuvert()) {
            evenement.preventDefault();
            const premier = menuAvatar.querySelector('[role="menuitem"]:not([hidden])');
            if (premier) premier.focus();
        }

        // Garder le focus dans la barre latérale quand elle couvre la page (Tab / Maj+Tab)
        if (touche === "Tab" && tiroir.matches && coteOuvert()) {
            const focusables = Array.prototype.slice.call(cote.querySelectorAll("a[href], button:not([disabled]), input"))
                .filter(function (el) { return el.checkVisibility ? el.checkVisibility() : el.offsetParent; });
            if (!focusables.length) return;
            const premier = focusables[0];
            const dernier = focusables[focusables.length - 1];
            if (evenement.shiftKey && document.activeElement === premier) {
                evenement.preventDefault();
                dernier.focus();
            } else if (!evenement.shiftKey && document.activeElement === dernier) {
                evenement.preventDefault();
                premier.focus();
            }
        }
    });

    // ---------- Menu de l'étudiant connecté ou du visiteur ----------
    function afficherPour(connecte) {
        [menu, listeOnglets].forEach(function (liste) {
            liste.querySelectorAll("[data-pour]").forEach(function (li) {
                li.hidden = (li.dataset.pour === "etudiant") !== connecte;
            });
        });
    }
    afficherPour(sessionProbable());
    document.addEventListener("DOMContentLoaded", function () {
        if (typeof supabaseClient === "undefined") return;
        supabaseClient.auth.onAuthStateChange(function (_evenement, session) { afficherPour(Boolean(session)); });
    });

    // ---------- Petite API pour les autres scripts ----------
    window.GLNav = Object.freeze({
        // adresse(page) donne l'adresse de cette page pour la classe de l'étudiant
        lierClasse: function (adresse) {
            document.querySelectorAll("[data-page-classe]").forEach(function (lien) {
                const base = adresse(lien.dataset.pageClasse);
                const suite = lien.dataset.suite || "";
                lien.href = base + (base.indexOf("?") !== -1 ? suite.replace("?", "&") : suite);
            });
        },
        marquerRaccourci: marquerRaccourci,
        pageReelle: pageReelle,
        fermerMenuAvatar: function () { fermerMenuAvatar(false); },
        ouvrirRecherche: ouvrirRecherche
    });
})();

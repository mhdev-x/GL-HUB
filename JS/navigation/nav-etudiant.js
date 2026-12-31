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
//  1. en haut : logo, menu, recherche, cloche, bouton de thème et zone du compte
//     (bouton « Se connecter » ou avatar avec son petit menu) ;
//     - étudiant connecté : Ma journée, Infos, Semaine, Matières, Classes ;
//     - visiteur : Accueil, Classes, À propos, Contact ;
//  2. en bas, sur téléphone seulement : la barre d'onglets, avec les mêmes entrées
//     (le reste est dans la feuille « Plus ») ;
//  3. la « feuille » Classes qui monte du bas sur téléphone.
//
// Ce que ce fichier NE fait PAS (il le laisse aux autres fichiers) :
//  - auth.js          : connexion, avatar (initiales), pastille de messages ;
//  - classes-nav.js   : contenu du panneau Classes (3 colonnes) et de la feuille ;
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
    // Au-dessous de cette largeur (en pixels), on passe en mode téléphone.
    // C'est le même point de rupture que dans STYLES/navigation/nav.css.
    const LARGEUR_TELEPHONE = 768;
    const mobile = window.matchMedia("(max-width: " + LARGEUR_TELEPHONE + "px)");

    // Pages qui appartiennent à la « zone Classes » : le bouton Classes est alors mis en valeur.
    const PAGES_ZONE_CLASSES = [
        "acces-l2", "espace-l2", "responsable-l2", "emploi-du-temps-l2", "gestion-classe",
        "l1-2025-2026", "langageC", "systemedExploitation", "technologieWeb", "basedeDonnees", "algo"
    ];

    // Entrées de l'étudiant connecté. « pages » : celles où l'entrée est mise en valeur.
    // Les liens mènent à SA classe : classes-nav.js les complète (GLNav.lierClasse).
    const ENTREES_ETUDIANT = [
        { page: "index.html", texte: "Ma journée", court: "Journée", icone: "fa-sun", pages: ["index"] },
        { page: "infos.html", texte: "Infos", court: "Infos", icone: "fa-bullhorn", pages: ["infos", "annoncer"] },
        { page: "emploi-du-temps-l2.html", texte: "Semaine", court: "Semaine", icone: "fa-calendar-days", pages: ["emploi-du-temps-l2"] },
        { page: "espace-l2.html", texte: "Matières", court: "Matières", icone: "fa-folder-open", pages: ["espace-l2", "responsable-l2"] }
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
        return dernier.replace(/\.html$/, "") || "index";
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
    racine.setAttribute("aria-label", "Navigation principale");

    // .nav-interieur : la cloche (notifications-l2.js) cherche ce nom, ne le renomme pas.
    const interieur = creer("div", "nav-interieur nav-gl-interieur");

    // ----- Logo -----
    const logo = creer("a", "nav-logo nav-gl-logo");
    logo.href = "index.html";
    logo.append(icone("fa-user-graduate"), document.createTextNode("GL HUB"));

    // ----- Menu du centre (ordinateur) -----
    // On garde la classe "menu" : pwa.js y place le bouton « Installer l'application ».
    const menu = creer("ul", "menu nav-gl-menu");

    // Chaque ligne du menu et de la barre du bas est pour l'étudiant connecté, pour le visiteur,
    // ou pour les deux (sans data-pour). afficherPour() montre les bonnes.
    function fabriquerEntree(entree, telephone) {
        const li = creer("li");
        li.dataset.pour = "etudiant";
        const lien = creer("a", telephone ? "nav-gl-onglet" : "");
        lien.href = entree.page;
        if (entree.page !== "index.html") lien.dataset.pageClasse = entree.page;
        lien.append(icone(entree.icone), telephone ? creer("span", null, entree.court) : document.createTextNode(entree.texte));
        if (entree.pages.indexOf(page) !== -1) lien.setAttribute("aria-current", "page");
        li.appendChild(lien);
        return li;
    }

    const itemAccueil = creer("li");
    itemAccueil.dataset.pour = "visiteur";
    itemAccueil.appendChild(fabriquerLien("index.html", "fa-house", "Accueil"));

    // Classes : bouton + panneau large (rempli par classes-nav.js)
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

    const itemContact = creer("li");
    itemContact.dataset.pour = "visiteur";
    itemContact.appendChild(fabriquerLien("contact.html", "fa-envelope", "Contact"));

    const itemApropos = creer("li");
    itemApropos.dataset.pour = "visiteur";
    itemApropos.appendChild(fabriquerLien("apropos.html", "fa-circle-info", "À propos"));

    menu.append(itemAccueil);
    ENTREES_ETUDIANT.forEach(function (entree) { menu.appendChild(fabriquerEntree(entree, false)); });
    menu.append(itemClasses, itemApropos, itemContact);

    // ----- Recherche -----
    // Ordinateur : une icône qui ouvre un champ. Téléphone : l'onglet « Recherche » du bas
    // fait apparaître le même champ sous la barre. On garde #rechercheCours et
    // #resultatsRecherche : auth.js s'en sert pour lancer la recherche.
    const recherche = creer("div", "nav-gl-recherche item-recherche");

    const boutonRecherche = creer("button", "nav-gl-rond");
    boutonRecherche.type = "button";
    boutonRecherche.id = "boutonRecherche";
    boutonRecherche.setAttribute("aria-label", "Rechercher un cours");
    boutonRecherche.setAttribute("aria-expanded", "false");
    boutonRecherche.setAttribute("aria-controls", "formRecherche");
    boutonRecherche.appendChild(icone("fa-magnifying-glass"));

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

    recherche.append(boutonRecherche, formRecherche, resultats);

    // ----- Zone de droite : cloche + thème + compte -----
    // La cloche est ajoutée AU DÉBUT de .nav-actions par notifications-l2.js
    // (seulement pour les personnes concernées). Ordre final : cloche, thème, compte.
    const actions = creer("div", "nav-actions");

    const boutonTheme = creer("button", "theme-toggle");
    boutonTheme.type = "button";
    boutonTheme.id = "themeToggle";
    boutonTheme.setAttribute("aria-label", "Changer de thème");
    boutonTheme.appendChild(icone("fa-moon"));

    // #zoneAuthNav : auth.js affiche soit « Se connecter », soit l'avatar.
    const zoneAuth = creer("div", "nav-gl-auth");
    zoneAuth.id = "zoneAuthNav";

    // État déconnecté : un seul bouton
    const boutonAuth = creer("button", "nav-gl-connexion");
    boutonAuth.type = "button";
    boutonAuth.id = "boutonAuth";
    boutonAuth.hidden = sessionProbable();       // auth.js le remontre si la session a expiré
    boutonAuth.append(icone("fa-user"), document.createTextNode("Se connecter"));

    // État connecté : avatar rond (initiales) + petit menu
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
    boutonAvatar.appendChild(initiales);

    const menuAvatar = creer("ul", "nav-gl-menu-avatar");
    menuAvatar.id = "menuAvatar";
    menuAvatar.setAttribute("role", "menu");
    menuAvatar.hidden = true;

    // En-tête du menu : nom et e-mail (remplis par auth.js avec textContent)
    const enteteMenu = creer("li", "nav-gl-menu-entete");
    enteteMenu.setAttribute("role", "presentation");
    const nomAvatar = creer("strong");
    nomAvatar.id = "nomAvatar";
    const emailAvatar = creer("span");
    emailAvatar.id = "emailAvatar";
    enteteMenu.append(nomAvatar, emailAvatar);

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

    menuAvatar.append(enteteMenu, ligneProfil.li, ligneMessagerie.li, ligneAdmin.li, ligneSortie.li);
    compte.append(boutonAvatar, menuAvatar);
    zoneAuth.append(boutonAuth, compte);

    actions.append(boutonTheme, zoneAuth);

    interieur.append(logo, menu, recherche, actions);
    racine.replaceChildren(interieur);

    // =================================================================
    // 2. BARRE D'ONGLETS DU BAS (téléphone) + FEUILLE CLASSES
    // =================================================================
    const barreBas = creer("nav", "nav-gl-bas");
    barreBas.id = "navBas";
    barreBas.setAttribute("aria-label", "Navigation mobile");

    const listeOnglets = creer("ul");

    function fabriquerOnglet(balise, nomIcone, texte, id) {
        const li = creer("li");
        const element = creer(balise, "nav-gl-onglet");
        if (balise === "button") element.type = "button";
        if (id) element.id = id;
        element.append(icone(nomIcone), creer("span", null, texte));
        li.appendChild(element);
        return { li: li, element: element };
    }

    const ongletAccueil = fabriquerOnglet("a", "fa-house", "Accueil");
    ongletAccueil.element.href = "index.html";
    if (page === "index") ongletAccueil.element.setAttribute("aria-current", "page");

    const ongletClasses = fabriquerOnglet("button", "fa-people-group", "Classes", "ongletClasses");
    ongletClasses.element.setAttribute("aria-haspopup", "dialog");
    ongletClasses.element.setAttribute("aria-expanded", "false");
    ongletClasses.element.setAttribute("aria-controls", "feuilleClasses");
    if (surZoneClasses) ongletClasses.element.setAttribute("aria-current", "true");

    const ongletRecherche = fabriquerOnglet("button", "fa-magnifying-glass", "Recherche", "ongletRecherche");
    ongletRecherche.element.setAttribute("aria-expanded", "false");
    ongletRecherche.element.setAttribute("aria-controls", "formRecherche");

    const ongletProfil = fabriquerOnglet("a", "fa-user", "Profil", "ongletProfil");
    ongletProfil.element.href = "profil.html";
    if (page === "profil") ongletProfil.element.setAttribute("aria-current", "page");

    // « Plus » : donne accès à Contact et À propos, absents de la barre fine sur téléphone.
    const ongletPlus = fabriquerOnglet("button", "fa-ellipsis", "Plus", "ongletPlus");
    ongletPlus.element.setAttribute("aria-haspopup", "dialog");
    ongletPlus.element.setAttribute("aria-expanded", "false");
    ongletPlus.element.setAttribute("aria-controls", "feuillePlus");
    if (page === "contact" || page === "apropos") ongletPlus.element.setAttribute("aria-current", "true");

    [ongletAccueil, ongletClasses, ongletRecherche, ongletProfil].forEach(function (onglet) {
        onglet.li.dataset.pour = "visiteur";
        listeOnglets.appendChild(onglet.li);
    });
    ENTREES_ETUDIANT.forEach(function (entree) { listeOnglets.appendChild(fabriquerEntree(entree, true)); });
    listeOnglets.appendChild(ongletPlus.li);
    barreBas.appendChild(listeOnglets);

    // Fond assombri : on réutilise la classe .voile qui existe déjà (auth.css).
    // Il est partagé par les deux feuilles (une seule peut être ouverte à la fois).
    const voileFeuille = creer("div", "voile");
    voileFeuille.id = "voileFeuille";

    // Fabrique une feuille qui monte du bas : titre, bouton fermer et une zone de liste.
    function creerFeuille(id, titre, idListe, onglet) {
        const feuille = creer("div", "nav-gl-feuille");
        feuille.id = id;
        feuille.setAttribute("role", "dialog");
        feuille.setAttribute("aria-modal", "true");
        feuille.setAttribute("aria-labelledby", id + "Titre");
        feuille.hidden = true;

        const entete = creer("div", "nav-gl-feuille-entete");
        const titreFeuille = creer("h2", null, titre);
        titreFeuille.id = id + "Titre";
        const fermer = creer("button", "nav-gl-rond");
        fermer.type = "button";
        fermer.setAttribute("aria-label", "Fermer");
        fermer.appendChild(icone("fa-xmark"));
        entete.append(titreFeuille, fermer);

        const liste = creer("div", "nav-gl-feuille-liste");
        liste.id = idListe;

        feuille.append(entete, liste);
        return { feuille: feuille, liste: liste, fermer: fermer, onglet: onglet, delai: null };
    }

    // Feuille Classes : sa liste est remplie par classes-nav.js
    const feuilleClasses = creerFeuille("feuilleClasses", "Classes", "feuilleClassesListe", ongletClasses.element);

    // Feuille Plus : Contact et À propos (pwa.js y ajoute « Installer l'application » si besoin)
    const feuillePlus = creerFeuille("feuillePlus", "Plus", "feuillePlusListe", ongletPlus.element);
    const listePlus = creer("ul");
    listePlus.id = "menuPlus";
    const lignePlusContact = creer("li");
    lignePlusContact.appendChild(fabriquerLien("contact.html", "fa-envelope", "Contact"));
    const lignePlusApropos = creer("li");
    lignePlusApropos.appendChild(fabriquerLien("apropos.html", "fa-circle-info", "À propos"));
    // Étudiant connecté : ce qui n'a pas d'onglet dans la barre du bas
    function lignePlus(balise, nomIcone, texte, auClic) {
        const li = creer("li");
        li.dataset.pour = "etudiant";
        const element = creer(balise);
        if (balise === "button") element.type = "button";
        element.append(icone(nomIcone), document.createTextNode(texte));
        // setTimeout : la feuille « Plus » se ferme d'abord (écouteur général plus bas)
        if (auClic) element.addEventListener("click", function () { setTimeout(auClic, 0); });
        li.appendChild(element);
        return li;
    }
    const lignePlusProfil = lignePlus("a", "fa-user", "Mon profil et mes notifications");
    lignePlusProfil.firstChild.href = "profil.html";
    listePlus.append(
        lignePlusProfil,
        lignePlus("button", "fa-magnifying-glass", "Rechercher un cours", function () {
            window.scrollTo({ top: 0 });
            ouvrirRecherche();
        }),
        lignePlus("button", "fa-people-group", "Toutes les classes", function () { ouvrirFeuille(feuilleClasses); }),
        lignePlusContact, lignePlusApropos
    );
    feuillePlus.liste.appendChild(listePlus);

    document.body.append(barreBas, voileFeuille, feuilleClasses.feuille, feuillePlus.feuille);
    document.body.classList.add("nav-gl-bas-actif");   // sert au padding-bas (nav.css)

    // =================================================================
    // 3. COMPORTEMENTS
    // =================================================================

    // ---------- Recherche ----------
    function ouvrirRecherche() {
        recherche.classList.add("ouvert");
        racine.classList.add("nav-gl--recherche");
        boutonRecherche.setAttribute("aria-expanded", "true");
        ongletRecherche.element.setAttribute("aria-expanded", "true");
        champ.focus();
    }

    function fermerRecherche() {
        recherche.classList.remove("ouvert");
        racine.classList.remove("nav-gl--recherche");
        boutonRecherche.setAttribute("aria-expanded", "false");
        ongletRecherche.element.setAttribute("aria-expanded", "false");
        resultats.classList.remove("visible");
    }

    function recherchePasOuverte() {
        return !racine.classList.contains("nav-gl--recherche");
    }

    boutonRecherche.addEventListener("click", function () {
        if (recherchePasOuverte()) ouvrirRecherche(); else fermerRecherche();
    });

    ongletRecherche.element.addEventListener("click", function () {
        fermerFeuilles();
        if (recherchePasOuverte()) ouvrirRecherche(); else fermerRecherche();
        window.scrollTo({ top: 0 });
    });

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

    // ---------- Feuilles qui montent du bas (téléphone) ----------
    // Une seule feuille peut être ouverte à la fois : feuilleActive la retient.
    let feuilleActive = null;
    let focusAvantFeuille = null;

    function ouvrirFeuille(f) {
        if (!mobile.matches) return;
        if (feuilleActive === f) return;
        if (feuilleActive) fermerFeuille(false);   // on referme l'autre d'abord

        clearTimeout(f.delai);
        fermerRecherche();
        focusAvantFeuille = document.activeElement;
        feuilleActive = f;

        f.feuille.hidden = false;
        voileFeuille.classList.add("visible");
        document.body.classList.add("modale-ouverte");   // bloque le défilement derrière (classes-nav.css)
        f.onglet.setAttribute("aria-expanded", "true");

        // On attend une image avant d'ajouter la classe : sinon l'animation ne se joue pas
        requestAnimationFrame(function () { f.feuille.classList.add("ouverte"); });

        const premier = f.feuille.querySelector(".nav-gl-feuille-liste a, .nav-gl-feuille-liste button") || f.fermer;
        premier.focus();
    }

    function fermerFeuille(rendreLeFocus) {
        const f = feuilleActive;
        if (!f) return;
        feuilleActive = null;

        f.feuille.classList.remove("ouverte");
        voileFeuille.classList.remove("visible");
        document.body.classList.remove("modale-ouverte");
        f.onglet.setAttribute("aria-expanded", "false");

        // On cache vraiment la feuille après l'animation de descente
        f.delai = setTimeout(function () { f.feuille.hidden = true; }, 300);

        if (rendreLeFocus !== false) {
            (focusAvantFeuille && document.contains(focusAvantFeuille) ? focusAvantFeuille : f.onglet).focus();
        }
    }

    function fermerFeuilles() {
        fermerFeuille(false);
    }

    function basculerFeuille(f) {
        if (feuilleActive === f) fermerFeuille(); else ouvrirFeuille(f);
    }

    ongletClasses.element.addEventListener("click", function () { basculerFeuille(feuilleClasses); });
    ongletPlus.element.addEventListener("click", function () { basculerFeuille(feuillePlus); });
    feuilleClasses.fermer.addEventListener("click", function () { fermerFeuille(); });
    feuillePlus.fermer.addEventListener("click", function () { fermerFeuille(); });
    voileFeuille.addEventListener("click", function () { fermerFeuille(); });

    // Le tap sur un lien ou un bouton d'une liste ferme la feuille (l'action se lance ensuite toute seule)
    document.addEventListener("click", function (evenement) {
        if (feuilleActive && evenement.target.closest(".nav-gl-feuille-liste a, .nav-gl-feuille-liste button")) {
            fermerFeuille(false);
        }
    });

    // Si l'écran devient large (rotation de la tablette...), on referme la feuille
    function surChangementDeTaille() {
        if (!mobile.matches) {
            fermerFeuille(false);
            feuilleClasses.feuille.hidden = true;
            feuillePlus.feuille.hidden = true;
        }
    }
    if (mobile.addEventListener) mobile.addEventListener("change", surChangementDeTaille);
    else if (mobile.addListener) mobile.addListener(surChangementDeTaille);   // anciens Safari

    // ---------- Onglet Profil : si on n'est pas connecté, on ouvre la fenêtre de connexion ----------
    ongletProfil.element.addEventListener("click", async function (evenement) {
        if (typeof supabaseClient === "undefined" || !window.ouvrirModaleAuth) return;   // comportement normal du lien
        if (evenement.metaKey || evenement.ctrlKey || evenement.shiftKey) return;
        evenement.preventDefault();
        try {
            const reponse = await supabaseClient.auth.getSession();
            if (reponse && reponse.data && reponse.data.session) {
                window.location.href = "profil.html";
            } else {
                window.ouvrirModaleAuth();
            }
        } catch (erreur) {
            window.location.href = "profil.html";
        }
    });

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

        // Recherche : clic en dehors du champ (ordinateur seulement) -> on referme si le champ est vide
        if (!mobile.matches && !recherchePasOuverte() && !cible.closest(".nav-gl-recherche") && champ.value.trim() === "") {
            fermerRecherche();
        }
    });

    // ---------- Clavier ----------
    document.addEventListener("keydown", function (evenement) {
        const touche = evenement.key;

        if (touche === "Escape") {
            if (feuilleActive) { fermerFeuille(); return; }
            if (menuAvatarOuvert()) { fermerMenuAvatar(true); return; }
            if (!recherchePasOuverte()) {
                const etaitDansRecherche = recherche.contains(document.activeElement);
                fermerRecherche();
                if (etaitDansRecherche) (mobile.matches ? ongletRecherche.element : boutonRecherche).focus();
            }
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

        // Garder le focus dans la feuille tant qu'elle est ouverte (Tab / Maj+Tab)
        if (touche === "Tab" && feuilleActive) {
            const focusables = Array.prototype.slice.call(feuilleActive.feuille.querySelectorAll("a[href], button:not([disabled])"));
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
        [menu, listeOnglets, listePlus].forEach(function (liste) {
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
                lien.href = adresse(lien.dataset.pageClasse);
            });
        },
        fermerFeuilles: fermerFeuilles,
        fermerMenuAvatar: function () { fermerMenuAvatar(false); },
        ouvrirRecherche: ouvrirRecherche,
        fermerRecherche: fermerRecherche
    });
})();

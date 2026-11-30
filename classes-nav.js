
// ========================================================
// CLASSES - Menu "Classes" et adaptation des pages d'espace
//
// 1. Le menu "Classes" est construit ici (L1, L2, archive).
// 2. window.GLClasse indique la classe de la page courante.
// 3. Les liens, textes et fonctionnalités sont adaptés selon
//    la classe sélectionnée.
//
// Pour ajouter une classe plus tard :
// - ajouter une configuration dans CLASSES ;
// - ajouter la classe correspondante dans Supabase.
//
// IMPORTANT :
// La véritable protection des données est assurée par les
// politiques RLS de Supabase. Ce fichier gère uniquement
// la navigation et l'affichage.
// ========================================================

(function () {

    // ====================================================
    // CONFIGURATION GÉNÉRALE
    // ====================================================

    const SLUG_PAR_DEFAUT = "l2-gl-2026-2027";
    const CLE_REPRISE = "glhubReprendreClasse";

    const PAGE_ACCES = "acces-l2.html";
    const PAGE_ESPACE = "espace-l2.html";
    const PAGE_GESTION = "gestion-classe.html";

    // Pages dont les liens dépendent de la classe sélectionnée.

    const PAGES_CLASSE = [
        "acces-l2.html",
        "espace-l2.html",
        "responsable-l2.html",
        "emploi-du-temps-l2.html",
        "gestion-classe.html"
    ];


    // ====================================================
    // CONFIGURATION DES CLASSES
    // ====================================================

        const CLASSES = [
        {
            slug: "l1-gl-2026-2027",
            libelle: "L1 Génie Logiciel",
            court: "L1",
            long: "Licence 1",
            icone: "fa-book-open",

            emploiDuTemps: true,
            gestionParResponsable: true
        },

        {
            slug: "l2-gl-2026-2027",
            libelle: "L2 Génie Logiciel",
            court: "L2",
            long: "Licence 2",
            icone: "fa-graduation-cap",

            emploiDuTemps: true,
            gestionParResponsable: true
        }
    ];


    // ====================================================
    // DÉTECTION DE LA CLASSE COURANTE
    // ====================================================

    const slugDemande =
        new URLSearchParams(window.location.search).get("classe");

    const configCourante =
        CLASSES.find(c => c.slug === slugDemande) ||
        CLASSES.find(c => c.slug === SLUG_PAR_DEFAUT);

    const parDefaut =
        configCourante.slug === SLUG_PAR_DEFAUT;


    // ====================================================
    // CONSTRUCTION DES URLS
    // ====================================================

    // La L2 conserve ses anciennes adresses.
    // Les autres classes utilisent ?classe=...

    const url = (page, slug) => {

        const cible = slug || configCourante.slug;

        return cible === SLUG_PAR_DEFAUT
            ? page
            : `${page}?classe=${encodeURIComponent(cible)}`;
    };


    // ====================================================
    // API GLOBALE DES CLASSES
    // ====================================================

    window.GLClasse = Object.freeze({

        slug: configCourante.slug,
        config: configCourante,
        parDefaut: parDefaut,
        url: url,
        toutes: CLASSES

    });


    const pageCourante = () =>
        window.location.pathname.split("/").pop() || "index.html";


    // ====================================================
    // DÉTERMINER LA DESTINATION D'UN UTILISATEUR
    // ====================================================

    const destination = async (slug, utilisateur) => {

        try {

            // Recherche de la classe dans Supabase.

            const { data: classe, error: erreurClasse } =
                await supabaseClient
                    .from("classes")
                    .select("id")
                    .eq("slug", slug)
                    .maybeSingle();

            if (erreurClasse || !classe) {
                return url(PAGE_ACCES, slug);
            }


            // Vérification de l'appartenance à la classe
            // et du statut administrateur.

            const [reponseMembre, reponseAdmin] = await Promise.all([

                supabaseClient
                    .from("membres_classe")
                    .select("role")
                    .eq("classe_id", classe.id)
                    .eq("user_id", utilisateur.id)
                    .maybeSingle(),

                supabaseClient
                    .from("admins")
                    .select("user_id")
                    .eq("user_id", utilisateur.id)
                    .maybeSingle()

            ]);


            // Un membre ou un administrateur peut accéder
            // à l'espace correspondant.

            if (reponseMembre.data || reponseAdmin.data) {
                return url(PAGE_ESPACE, slug);
            }

            // Sinon, il doit passer par la page d'accès.

            return url(PAGE_ACCES, slug);

        } catch (e) {

            console.error("Menu Classes :", e);

            return url(PAGE_ACCES, slug);
        }
    };


    // ====================================================
    // OUVERTURE D'UN ESPACE DE CLASSE
    // ====================================================

    const ouvrirClasse = async (slug, evenement) => {

        if (evenement && evenement.preventDefault) {
            evenement.preventDefault();
        }

        const { data } =
            await supabaseClient.auth.getSession();


        // Utilisateur non connecté.

        if (!data.session) {

            if (window.ouvrirModaleAuth) {

                // Mémorisation de la classe demandée.
                // L'utilisateur sera redirigé après connexion.

                try {
                    sessionStorage.setItem(CLE_REPRISE, slug);
                } catch (_) {
                    // Le stockage peut être indisponible.
                }

                window.ouvrirModaleAuth();

            } else {

                window.location.href = url(PAGE_ACCES, slug);
            }

            return;
        }


        // Utilisateur connecté :
        // déterminer sa destination.

        window.location.href =
            await destination(slug, data.session.user);
    };


    // ====================================================
    // OUVERTURE DE L'ARCHIVE PÉDAGOGIQUE
    // ====================================================

    const ouvrirArchive = () => {

        const boutonMatieres =
            document.querySelector("#boutonMatieres");

        if (boutonMatieres) {
            boutonMatieres.click();
        }
    };


    // ====================================================
    // API DE NAVIGATION HISTORIQUE
    // ====================================================

    // Ces noms sont conservés pour éviter de casser
    // d'éventuels appels provenant d'autres scripts.

    window.GLClasses = Object.freeze({

        ouvrirL2: (evenement) =>
            ouvrirClasse(SLUG_PAR_DEFAUT, evenement),

        ouvrirL1: ouvrirArchive,

        ouvrirClasse: ouvrirClasse,

        ouvrirArchive: ouvrirArchive

    });


    // ====================================================
    // OUTIL DE CRÉATION DES ICÔNES
    // ====================================================

    const creerIcone = (classes) => {

        const icone = document.createElement("i");

        icone.className = `fa-solid ${classes}`;
        icone.setAttribute("aria-hidden", "true");

        return icone;
    };


    // ====================================================
    // CONSTRUCTION DU MENU "CLASSES"
    // ====================================================

    const declencheur =
        document.querySelector("#declencheurClasses");

    const sousMenu =
        document.querySelector("#sousMenuClasses");


    if (declencheur && sousMenu) {

        // -----------------------------------------------
        // Liens des classes actives
        // -----------------------------------------------

        const elementsMenu = CLASSES.map(config => {

            const li = document.createElement("li");

            const lien = document.createElement("a");

            lien.id = `choix-${config.slug}`;
            lien.href = url(PAGE_ACCES, config.slug);

            lien.append(
                creerIcone(config.icone),
                config.libelle
            );

            lien.addEventListener("click", (evenement) => {

                fermerMenu();

                ouvrirClasse(config.slug, evenement);
            });

            li.appendChild(lien);

            return li;
        });


        // -----------------------------------------------
        // Entrée de l'archive
        // -----------------------------------------------

        const liArchive = document.createElement("li");

        const boutonArchive =
            document.createElement("button");

        boutonArchive.type = "button";
        boutonArchive.id = "choixArchive";

        boutonArchive.append(
            creerIcone("fa-box-archive"),
            "Archive L1 2025-2026"
        );

        boutonArchive.addEventListener("click", () => {

            fermerMenu();

            ouvrirArchive();
        });

        liArchive.appendChild(boutonArchive);


        // Injection des éléments du menu.

        sousMenu.replaceChildren(
            ...elementsMenu,
            liArchive
        );


        // -----------------------------------------------
        // Gestion ouverture / fermeture
        // -----------------------------------------------

        const ouvrirMenu = () => {

            sousMenu.hidden = false;

            declencheur.setAttribute(
                "aria-expanded",
                "true"
            );
        };


        function fermerMenu() {

            sousMenu.hidden = true;

            declencheur.setAttribute(
                "aria-expanded",
                "false"
            );
        }


        const basculerMenu = () => {

            sousMenu.hidden
                ? ouvrirMenu()
                : fermerMenu();
        };


        declencheur.addEventListener(
            "click",
            basculerMenu
        );


        // -----------------------------------------------
        // Navigation clavier
        // -----------------------------------------------

        declencheur.addEventListener("keydown", (evenement) => {

            if (
                evenement.key === "Enter" ||
                evenement.key === " " ||
                evenement.key === "ArrowDown"
            ) {

                evenement.preventDefault();

                ouvrirMenu();

                const premier =
                    sousMenu.querySelector("button, a");

                if (premier) {
                    premier.focus();
                }

            } else if (evenement.key === "Escape") {

                fermerMenu();
            }
        });


        sousMenu.addEventListener("keydown", (evenement) => {

            if (evenement.key === "Escape") {

                fermerMenu();

                declencheur.focus();

                return;
            }


            if (
                evenement.key === "ArrowDown" ||
                evenement.key === "ArrowUp"
            ) {

                evenement.preventDefault();

                const elements = Array.from(
                    sousMenu.querySelectorAll("button, a")
                );

                const index =
                    elements.indexOf(document.activeElement);

                const suivant =
                    evenement.key === "ArrowDown"
                        ? index + 1
                        : index - 1;

                elements[
                    (suivant + elements.length) % elements.length
                ].focus();
            }
        });


        // Fermeture lorsque l'utilisateur clique ailleurs.

        document.addEventListener("click", (evenement) => {

            if (
                !sousMenu.hidden &&
                !evenement.target.closest(".menu-classes")
            ) {

                fermerMenu();
            }
        });
    }


    // ====================================================
    // REPRISE APRÈS CONNEXION
    // ====================================================

    const reprendreSiDemande = async (session) => {

        let slug = null;

        try {

            slug = sessionStorage.getItem(CLE_REPRISE);

        } catch (_) {

            return;
        }


        if (!slug || !session) {
            return;
        }


        try {

            sessionStorage.removeItem(CLE_REPRISE);

        } catch (_) {

            // Rien à faire si le stockage est indisponible.
        }


        // Vérifier que le slug existe toujours.

        if (!CLASSES.some(config => config.slug === slug)) {
            slug = SLUG_PAR_DEFAUT;
        }


        // Redirection vers la destination appropriée.

        window.location.href =
            await destination(slug, session.user);
    };


    // Écoute des événements d'authentification Supabase.

    supabaseClient.auth.onAuthStateChange(
        (evenement, session) => {

            if (
                evenement === "SIGNED_IN" ||
                evenement === "INITIAL_SESSION"
            ) {

                // On évite d'appeler Supabase directement
                // pendant le callback d'authentification.

                setTimeout(
                    () => reprendreSiDemande(session),
                    0
                );
            }
        }
    );


    // ====================================================
    // ADAPTATION DES PAGES D'ESPACE DE CLASSE
    // ====================================================

    const main = document.querySelector("main");

    const page = pageCourante();

    const estPageClasse =
        PAGES_CLASSE.includes(page);


    // ====================================================
    // TEXTES PROPRES À LA GESTION PAR RESPONSABLE
    // ====================================================

    const CORRECTIONS_RESPONSABLE = [

        [
            "L'administrateur compare ton numéro WhatsApp",
            "Le responsable de ta classe compare ton numéro WhatsApp"
        ],

        [
            "seul l'administrateur peut le voir",
            "seuls le responsable de ta classe et l'administrateur peuvent le voir"
        ],

        [
            "l'administrateur la vérifiera",
            "le responsable de la classe la vérifiera"
        ],

        [
            "Demande à l'administrateur d'en ajouter.",
            "Ajoute-en depuis la page « Gérer la classe »."
        ]

    ];


    // Les contenus dynamiques et les champs de saisie
    // ne doivent pas être modifiés automatiquement.

    const SAUF_TEXTES = [
        "#grilleRessources",
        "#grilleSemaine",
        "#listeMesDepots",
        "#filtresMatieres",
        "#filtresCategories",
        "input",
        "textarea",
        "select",
        "option",
        "script",
        "style"
    ].join(", ");


    // ====================================================
    // ADAPTATION DES LIENS
    // ====================================================

    const adapterLiens = () => {

        document.querySelectorAll("a[href]").forEach(lien => {

            const href = lien.getAttribute("href");

            if (
                !href ||
                href.includes("?") ||
                href.includes("#") ||
                /^[a-z]+:/i.test(href)
            ) {
                return;
            }


            // La L2 conserve ses liens d'origine.

            if (parDefaut) {
                return;
            }


            // Adapter les liens internes à la classe.

            if (PAGES_CLASSE.includes(href)) {

                lien.setAttribute(
                    "href",
                    url(href)
                );

            } else if (href === "admin-l2.html") {

                // La gestion des autres classes passe
                // par la page de gestion centralisée.

                lien.setAttribute(
                    "href",
                    url(PAGE_GESTION)
                );
            }
        });
    };


    // ====================================================
    // ADAPTATION DES TEXTES
    // ====================================================

    const adapterTextes = () => {

        if (parDefaut || !main) {
            return;
        }


        const remplacer = (texte) => {

            let resultat = texte

                .replace(/\bL2\b/g, configCourante.court)

                .replace(
                    /Licence 2/g,
                    configCourante.long
                );


            // Adaptations supplémentaires pour une classe
            // dont la gestion est confiée à un responsable.

            if (configCourante.gestionParResponsable) {

                CORRECTIONS_RESPONSABLE.forEach(
                    ([ancien, nouveau]) => {

                        resultat = resultat
                            .split(ancien)
                            .join(nouveau);
                    }
                );
            }

            return resultat;
        };


        // Parcours des nœuds texte du contenu principal.

        const marche = document.createTreeWalker(
            main,
            NodeFilter.SHOW_TEXT
        );

        let noeud;

        while ((noeud = marche.nextNode())) {

            const parent = noeud.parentElement;

            if (
                !parent ||
                parent.closest(SAUF_TEXTES)
            ) {
                continue;
            }


            const nouveau = remplacer(noeud.nodeValue);

            if (nouveau !== noeud.nodeValue) {
                noeud.nodeValue = nouveau;
            }
        }


        // Adaptation du titre de la page.

        const titre = remplacer(document.title);

        if (titre !== document.title) {
            document.title = titre;
        }
    };


    // ====================================================
    // RACCOURCIS VERS LA GESTION DE CLASSE
    // ====================================================

    const ajouterRaccourcisGestion = () => {

        if (
            !estPageClasse ||
            page === PAGE_GESTION
        ) {
            return;
        }


        const fabriquer = (classes, texte) => {

            const lien = document.createElement("a");

            lien.id = "lienGestion";
            lien.href = url(PAGE_GESTION);
            lien.className = classes;

            lien.append(
                creerIcone("fa-user-gear"),
                texte
            );

            return lien;
        };


        // Page du responsable.

        if (page === "responsable-l2.html") {

            const zone =
                document.querySelector("#vueResponsable");

            if (
                zone &&
                !document.querySelector("#lienGestion")
            ) {

                const lien = fabriquer(
                    "bouton-accent bouton-clair bouton-lien",
                    "Gérer les demandes, les membres et les matières"
                );

                lien.style.marginBottom = "16px";

                zone.insertBefore(
                    lien,
                    zone.firstChild
                );
            }

            return;
        }


        // Pages d'accès et espace de classe.

        const selecteurSource =
            page === "acces-l2.html"
                ? "#lienResponsable"
                : page === "espace-l2.html"
                    ? "#lienDeposer"
                    : null;


        const source = selecteurSource
            ? document.querySelector(selecteurSource)
            : null;


        if (
            !source ||
            document.querySelector("#lienGestion")
        ) {
            return;
        }


        const copie = fabriquer(
            source.className,
            "Gérer la classe"
        );

        copie.hidden = source.hidden;

        source.insertAdjacentElement(
            "afterend",
            copie
        );


        // Synchronisation de la visibilité du raccourci.

        new MutationObserver(() => {

            copie.hidden = source.hidden;

        }).observe(source, {

            attributes: true,

            attributeFilter: ["hidden"]

        });
    };


    // ====================================================
    // APPLICATION DES ADAPTATIONS
    // ====================================================

    const adapterTout = () => {

        adapterLiens();

        adapterTextes();
    };


    if (estPageClasse && main) {

        ajouterRaccourcisGestion();

        adapterTout();


        // Les pages peuvent construire leur contenu
        // dynamiquement après le chargement initial.
        // On adapte donc également les nouveaux éléments.

        let planifie = false;

        const observateur = new MutationObserver(() => {

            if (planifie) {
                return;
            }

            planifie = true;

            requestAnimationFrame(() => {

                planifie = false;

                observateur.disconnect();

                adapterTout();

                observateur.observe(main, {

                    childList: true,

                    subtree: true,

                    characterData: true

                });
            });
        });


        observateur.observe(main, {

            childList: true,

            subtree: true,

            characterData: true

        });
    }

})();


// ========================================================
// CLASSES - Menu "Classes" et adaptation des pages d'espace
//
// 1. Le menu "Classes" est construit ici (grand panneau + feuille mobile).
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
    const PAGE_ARCHIVE = "l1-2025-2026.html";   // matières de la L1 2025-2026

    // Pages dont les liens dépendent de la classe sélectionnée.

    const PAGES_CLASSE = [
        "acces-l2.html",
        "espace-l2.html",
        "responsable-l2.html",
        "emploi-du-temps-l2.html",
        "gestion-classe.html",
        "infos.html",
        "annoncer.html"
    ];


    // ====================================================
    // CONFIGURATION DES CLASSES
    // ====================================================

    // Chaque classe suit exactement la même logique dans la navigation :
    // un clic passe par ouvrirClasse() (connexion si besoin, puis page d'accès
    // ou espace de la classe).
    //
    //  - annee          : année académique affichée dans le menu ;
    //  - archive        : true pour une ancienne année (rangée à part dans "Par niveau") ;
    //  - espaceMigre    : true = la classe a son propre espace (acces-l2.html, espace-l2.html...).
    //                     false = TEMPORAIRE : ses cours sont encore dans les pages de matières,
    //                     le clic ouvre donc le panneau des matières (comme avant).
    //                     Quand tu auras migré les anciennes ressources vers le système des
    //                     classes, passe simplement espaceMigre à true.
    //
    // Pour ajouter une classe plus tard : une entrée ici + une ligne dans la table Supabase "classes".
    // (La table donne ensuite l'année, l'étiquette "Gratuit" et l'ordre d'affichage.)

    const CLASSES = [
        {
            slug: "l1-gl-2026-2027",
            libelle: "L1 Génie Logiciel",
            court: "L1",
            long: "Licence 1",
            icone: "fa-book-open",
            idHistorique: "choixL1",
            pageAdmin: "admin-l1.html",      // page d'administration de cette classe (lien « Administration »)
            annee: "2026-2027",
            archive: false,
            espaceMigre: true,

            emploiDuTemps: true,
            gestionParResponsable: true
        },

        {
            slug: "l2-gl-2026-2027",
            libelle: "L2 Génie Logiciel",
            court: "L2",
            long: "Licence 2",
            icone: "fa-graduation-cap",
            idHistorique: "choixL2",
            pageAdmin: "admin-l2.html",
            annee: "2026-2027",
            archive: false,
            espaceMigre: true,

            emploiDuTemps: true,
            gestionParResponsable: true
        },

        {
            slug: "l1-gl-2025-2026",
            libelle: "L1 Génie Logiciel",
            court: "L1",
            long: "Licence 1",
            icone: "fa-box-archive",
            annee: "2025-2026",
            archive: true,

            // Clé gardée par niveau.js pour mémoriser « ton dernier choix » sur la page d'accueil
            // (même valeur qu'avant la refonte : les choix déjà mémorisés continuent de marcher).
            cleMemoire: "archive-l1-2025-2026",
            espaceMigre: false,          // TEMPORAIRE : voir le commentaire plus haut

            emploiDuTemps: false,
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

    // ----- La classe de l'étudiant -----
    // Les pages de classe la connaissent par leur adresse. Ailleurs (accueil, profil...),
    // on garde la dernière ouverte sur cet appareil, vérifiée avec ses vraies classes.

    const CLE_MA_CLASSE = "glhubMaClasse";

    const lireMaClasse = () => {
        try {
            return localStorage.getItem(CLE_MA_CLASSE);
        } catch (_) {
            return null;                       // stockage bloqué
        }
    };

    const retenirMaClasse = (slug) => {
        try {
            if (slug) localStorage.setItem(CLE_MA_CLASSE, slug);
            else localStorage.removeItem(CLE_MA_CLASSE);
        } catch (_) { /* pas grave : elle sera cherchée à nouveau */ }
        if (window.GLNav) {
            window.GLNav.lierClasse((page) => url(page, slug || configCourante.slug));
        }
    };

    // Les classes dont il est membre (toutes pour l'administrateur) ; s'il y en a plusieurs,
    // la dernière ouverte. Donne { ...config, id, role } ou null s'il n'a pas de classe.
    // La protection reste en base (RLS) : ici on choisit seulement quoi afficher.
    const trouverMaClasse = async (idUtilisateur, slugVoulu) => {
        const [membre, admin, classes] = await Promise.all([
            supabaseClient.from("membres_classe").select("classe_id, role").eq("user_id", idUtilisateur),
            supabaseClient.from("admins").select("user_id").eq("user_id", idUtilisateur).maybeSingle(),
            supabaseClient.from("classes").select("id, slug")
        ]);
        const erreur = membre.error || admin.error || classes.error;
        if (erreur) throw erreur;

        const roles = new Map(membre.data.map((m) => [m.classe_id, m.role]));
        const possibles = CLASSES
            .filter((config) => !config.archive)
            .map((config) => ({ config, ligne: classes.data.find((c) => c.slug === config.slug) }))
            .filter(({ ligne }) => ligne && (admin.data || roles.has(ligne.id)));

        let choisie;
        if (slugVoulu) {
            choisie = possibles.find(({ config }) => config.slug === slugVoulu);
        } else {
            const derniere = lireMaClasse();
            choisie = possibles.find(({ config }) => config.slug === derniere)
                || possibles.find(({ ligne }) => roles.has(ligne.id))
                || possibles.find(({ config }) => config.slug === SLUG_PAR_DEFAUT)
                || possibles[0];
            retenirMaClasse(choisie ? choisie.config.slug : null);
        }
        if (!choisie) return null;
        return {
            ...choisie.config,
            id: choisie.ligne.id,
            estAdmin: Boolean(admin.data),
            peutGerer: Boolean(admin.data) || roles.get(choisie.ligne.id) === "responsable"
        };
    };

    window.GLClasse = Object.freeze({

        trouver: trouverMaClasse,

        slug: configCourante.slug,
        config: configCourante,
        parDefaut: parDefaut,
        url: url,

        // "toutes" ne contient que les classes de l'année en cours : accueil.js s'en sert
        // pour ses cartes et ajoute lui-même la carte de l'archive (pas de doublon).
        toutes: CLASSES.filter(config => !config.archive),

        // La liste complète, archives comprises.
        toutesAvecArchives: CLASSES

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
        window.location.href = PAGE_ARCHIVE;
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

        ouvrirArchive: ouvrirArchive,

        // Matières de l'archive (nom, page, icone), pour la carte de l'accueil.
        matieresArchive: () => MATIERES,

        // Même comportement que dans les menus : classe normale ou archive (espaceMigre: false).
        // (fonction fléchée : ouvrirEntree est définie plus bas dans le fichier)
        ouvrirEntree: (config, evenement) => ouvrirEntree(config, evenement)

    });


    // ====================================================
    // OUTIL DE CRÉATION DES ICÔNES
    // ====================================================

    const creerIcone = (classes) => {

        const icone = document.createElement("i");

        // Si on donne déjà la famille (ex. "fa-brands fa-windows"), on la garde.
        icone.className = /\bfa-(solid|brands|regular)\b/.test(classes)
            ? classes
            : `fa-solid ${classes}`;
        icone.setAttribute("aria-hidden", "true");

        return icone;
    };


    // ====================================================
    // CONSTRUCTION DU MENU "CLASSES"
    // ====================================================
    //
    // Deux endroits sont remplis avec les mêmes données :
    //  - #sousMenuClasses     : grand panneau à 3 colonnes (ordinateur) ;
    //  - #feuilleClassesListe : liste de la feuille qui monte du bas (téléphone).
    // Ces deux éléments sont créés par nav-etudiant.js.

    const declencheur =
        document.querySelector("#declencheurClasses");

    const sousMenu =
        document.querySelector("#sousMenuClasses");

    const listeFeuille =
        document.querySelector("#feuilleClassesListe");


    // Les 5 matières (mêmes pages que dans l1-2025-2026.html).

    const MATIERES = [
        { nom: "Langage C",              page: "langageC.html",        icone: "fa-solid fa-bug" },
        { nom: "Système d'Exploitation", page: "systemedExploitation.html", icone: "fa-brands fa-windows" },
        { nom: "Technologie Web",        page: "technologieWeb.html",  icone: "fa-solid fa-laptop-code" },
        { nom: "Base de Données",        page: "basedeDonnees.html",   icone: "fa-solid fa-database" },
        { nom: "Algorithme",             page: "algo.html",            icone: "fa-solid fa-brain" }
    ];


    // État affiché dans le menu. Au départ il vient de CLASSES (ci-dessus) ;
    // si la table Supabase "classes" répond, on met à jour l'année, "Gratuit" et l'ordre.

    const etatClasses = CLASSES.map((config, rang) => ({
        config: config,
        annee: config.annee,
        // "Gratuit" ne concerne QUE l'archive (L1 2025-2026) : les classes de l'année en cours
        // demandent d'être étudiant de la classe pour être acceptée par l'admin ou le responsable.
        gratuit: config.archive === true,
        ordre: rang
    }));


    const fermerMenu = () => {

        if (sousMenu) {
            sousMenu.hidden = true;
        }

        if (declencheur) {
            declencheur.setAttribute("aria-expanded", "false");
        }
    };

    const ouvrirMenu = () => {

        if (!sousMenu || !declencheur) {
            return;
        }

        sousMenu.hidden = false;

        declencheur.setAttribute("aria-expanded", "true");
    };

    // Ferme la feuille du téléphone (si elle existe).
    const fermerFeuilles = () => {

        if (window.GLNav && window.GLNav.fermerFeuilles) {
            window.GLNav.fermerFeuilles();
        }
    };


    // Ce qui se passe quand on choisit une classe : TOUTES les classes passent par ici.

    const ouvrirEntree = (config, evenement) => {

        if (config.espaceMigre === false) {

            // Classe dont les cours sont encore dans les pages de matières.
            if (evenement && evenement.preventDefault) {
                evenement.preventDefault();
            }

            return ouvrirArchive();
        }

        return ouvrirClasse(config.slug, evenement);
    };


    // Petits outils de construction (createElement + textContent, jamais innerHTML).

    const creerTexte = (balise, classe, texte) => {

        const element = document.createElement(balise);

        if (classe) {
            element.className = classe;
        }

        element.textContent = texte;

        return element;
    };

    const creerEtiquette = () =>
        creerTexte("span", "nav-gl-etiquette", "Gratuit");

    // Lien d'une classe : même construction partout (panneau, feuille).
    const creerLienClasse = (entree) => {

        const lien = document.createElement("a");

        // Le href sert au clic droit / ouverture dans un nouvel onglet.
        lien.href = entree.config.espaceMigre === false
            ? PAGE_ARCHIVE
            : url(PAGE_ACCES, entree.config.slug);

        lien.addEventListener("click", (evenement) => {

            fermerMenu();

            ouvrirEntree(entree.config, evenement);
        });

        // Mise en valeur de la classe dont on est en train de regarder la page.
        if (
            entree.config.espaceMigre === false
                ? pageCourante() === PAGE_ARCHIVE
                : PAGES_CLASSE.includes(pageCourante()) &&
                  entree.config.slug === configCourante.slug
        ) {
            lien.setAttribute("aria-current", "page");
        }

        return lien;
    };


    const creerColonne = (titre, note) => {

        const colonne = document.createElement("section");
        colonne.className = "nav-gl-colonne";

        const liste = document.createElement("ul");

        colonne.appendChild(creerTexte("h3", "", titre));

        // Petite phrase sous le titre pour éviter les erreurs (ex. : matières = L1 2025-2026).
        if (note) {
            colonne.appendChild(creerTexte("p", "nav-gl-colonne-note", note));
        }

        colonne.appendChild(liste);

        return { colonne: colonne, liste: liste };
    };


    const construireMenus = () => {

        const classesTriees = etatClasses
            .slice()
            .sort((a, b) => a.ordre - b.ordre);

        // ----- Grand panneau (ordinateur) -----

        if (sousMenu) {

            // Colonne 1 : par niveau (les classes de l'année en cours)

            const parNiveau = creerColonne("Par niveau");

            classesTriees
                .filter((entree) => !entree.config.archive)
                .forEach((entree) => {

                    const lien = creerLienClasse(entree);

                    if (entree.config.idHistorique) {
                        lien.id = entree.config.idHistorique;
                    }

                    lien.append(
                        creerIcone(entree.config.icone),
                        document.createTextNode(entree.config.libelle)
                    );

                    const item = document.createElement("li");
                    item.appendChild(lien);
                    parNiveau.liste.appendChild(item);
                });


            // Colonne 2 : par année académique (les années récentes d'abord)

            const parAnnee = creerColonne("Année académique");

            const annees = Array.from(
                new Set(classesTriees.map((entree) => entree.annee))
            ).sort().reverse();

            annees.forEach((annee) => {

                const classesDeLAnnee = classesTriees
                    .filter((entree) => entree.annee === annee);

                const bloc = document.createElement("li");
                bloc.className = "nav-gl-annee";

                const titre = creerTexte("p", "nav-gl-annee-titre", annee);

                const sousListe = document.createElement("ul");

                classesDeLAnnee.forEach((entree) => {

                    const lien = creerLienClasse(entree);

                    lien.append(document.createTextNode(entree.config.libelle));

                    // "Gratuit" apparaît sur la classe concernée (L1 2025-2026), pas sur l'année.
                    if (entree.gratuit) {
                        lien.appendChild(creerEtiquette());
                    }

                    const item = document.createElement("li");
                    item.appendChild(lien);
                    sousListe.appendChild(item);
                });

                bloc.append(titre, sousListe);
                parAnnee.liste.appendChild(bloc);
            });


            // Colonne 3 : par matière

            // Les matières ne concernent que la classe archive (L1 2025-2026) :
            // on le dit clairement sous le titre.
            const archivePourMatieres = etatClasses.find((e) => e.config.archive);

            const parMatiere = creerColonne(
                "Par matière",
                archivePourMatieres
                    ? `Cours de la ${archivePourMatieres.config.libelle} ${archivePourMatieres.annee}`
                    : ""
            );

            MATIERES.forEach((matiere) => {

                const lien = document.createElement("a");
                lien.href = matiere.page;

                if (pageCourante() === matiere.page) {
                    lien.setAttribute("aria-current", "page");
                }

                lien.append(
                    creerIcone(matiere.icone),
                    document.createTextNode(matiere.nom)
                );

                const item = document.createElement("li");
                item.appendChild(lien);
                parMatiere.liste.appendChild(item);
            });


            sousMenu.replaceChildren(
                parNiveau.colonne,
                parAnnee.colonne,
                parMatiere.colonne
            );
        }


        // ----- Feuille (téléphone) : une ligne par classe, toutes identiques -----

        if (listeFeuille) {

            const liste = document.createElement("ul");

            classesTriees.forEach((entree) => {

                const lien = creerLienClasse(entree);

                const texte = document.createElement("span");
                texte.className = "nav-gl-feuille-texte";

                texte.append(
                    creerTexte("span", "", entree.config.libelle),
                    creerTexte("span", "nav-gl-feuille-sous", entree.annee)
                );

                lien.append(creerIcone(entree.config.icone), texte);

                if (entree.gratuit) {
                    lien.appendChild(creerEtiquette());
                }

                const item = document.createElement("li");
                item.appendChild(lien);
                liste.appendChild(item);
            });

            listeFeuille.replaceChildren(liste);
        }
    };


    // On construit tout de suite avec la configuration (le menu marche même sans réseau).

    construireMenus();


    // Puis on complète avec la table Supabase "classes".
    // Si la lecture échoue (colonne absente, accès refusé...), le menu reste tel quel.

    const chargerClassesDepuisBase = async () => {

        if (typeof supabaseClient === "undefined") {
            return;
        }

        try {

            const { data, error } = await supabaseClient
                .from("classes")
                .select("slug, annee_academique, archive_gratuite, ordre");

            if (error || !Array.isArray(data) || data.length === 0) {
                return;
            }

            data.forEach((ligne) => {

                const entree = etatClasses.find(
                    (e) => e.config.slug === ligne.slug
                );

                // On ignore les classes inconnues du fichier : leurs pages ne sauraient pas s'adapter.
                if (!entree) {
                    return;
                }

                if (ligne.annee_academique) {

                    // "2026/2027" s'affiche "2026-2027".
                    entree.annee = String(ligne.annee_academique)
                        .replace(/\//g, "-")
                        .trim();
                }

                // Même si la base se trompe sur une classe de l'année en cours,
                // l'étiquette "Gratuit" ne s'affiche que sur une archive.
                entree.gratuit = entree.config.archive === true &&
                    ligne.archive_gratuite === true;

                if (typeof ligne.ordre === "number") {
                    entree.ordre = ligne.ordre;
                }
            });

            construireMenus();

        } catch (erreur) {

            console.warn("[GL HUB] Classes : lecture de la table impossible.", erreur);
        }
    };

    chargerClassesDepuisBase();


    // ----- Ouverture, fermeture et clavier du grand panneau -----

    if (declencheur && sousMenu) {

        declencheur.addEventListener("click", () => {

            if (sousMenu.hidden) {
                ouvrirMenu();
            } else {
                fermerMenu();
            }
        });

        // Flèche bas : ouvre le panneau et va sur le premier lien.
        // (Entrée et Espace marchent déjà tout seuls : c'est un vrai bouton.)

        declencheur.addEventListener("keydown", (evenement) => {

            if (evenement.key === "ArrowDown") {

                evenement.preventDefault();

                ouvrirMenu();

                const premier = sousMenu.querySelector("a, button");

                if (premier) {
                    premier.focus();
                }
            }

            if (evenement.key === "Escape") {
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
                evenement.key !== "ArrowDown" &&
                evenement.key !== "ArrowUp"
            ) {
                return;
            }

            evenement.preventDefault();

            const elements = Array.from(
                sousMenu.querySelectorAll("a, button")
            );

            const index = elements.indexOf(document.activeElement);

            const suivant = evenement.key === "ArrowDown"
                ? index + 1
                : index - 1;

            if (elements.length > 0) {
                elements[(suivant + elements.length) % elements.length].focus();
            }
        });

        // Clic en dehors du menu : on le ferme.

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


        // Classe dont les cours sont encore dans les pages de matières :
        // on ouvre la page qui les présente.

        const configReprise = CLASSES.find(config => config.slug === slug);

        if (configReprise && configReprise.espaceMigre === false) {
            ouvrirArchive();
            return;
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

    // Liens du menu : la classe de la page, sinon la dernière ouverte
    if (PAGES_CLASSE.includes(page) && page !== PAGE_ACCES) {
        retenirMaClasse(configCourante.slug);
    } else {
        retenirMaClasse(CLASSES.some((c) => c.slug === lireMaClasse()) ? lireMaClasse() : null);

        // Première visite sur cet appareil : on cherche sa classe une fois (l'accueil le fait déjà)
        supabaseClient.auth.onAuthStateChange((evenement, session) => {
            if (evenement === "SIGNED_OUT") {
                retenirMaClasse(null);
            } else if (session && !lireMaClasse() && !document.querySelector("#tableauBord")) {
                setTimeout(() => trouverMaClasse(session.user.id).catch((e) => console.warn("Menu :", e)), 0);
            }
        });
    }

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
        "#annoncesMatiere",
        "#zoneInfos",
        "#prochainExamen",
        "#listePubliees",
        "#apercuAnnonce",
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

                // Le lien « Administration » mène à la page d'administration de CETTE classe
                // (pageAdmin dans CLASSES). Sans pageAdmin, on garde la page de gestion réduite.

                lien.setAttribute(
                    "href",
                    configCourante.pageAdmin || url(PAGE_GESTION)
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

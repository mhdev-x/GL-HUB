
// ========================================================
// CLASSES - Menu "Classes" et adaptation des pages d'espace
//
// 1. Le menu "Classes" est construit ici (barre latérale).
// 2. window.GLClasse indique la classe de la page courante.
// 3. Les liens, textes et fonctionnalités sont adaptés selon
//    la classe sélectionnée.
//
// Les classes viennent de la table Supabase "classes" : celles que l'admin crée
// (« Nouvelle année scolaire », « Ajouter une classe ») apparaissent toutes seules.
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

    const NIVEAU_PAR_DEFAUT = "l2-gl";         // espace-l2.html sans nom de classe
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

    // Une classe = un niveau, une filière et une année : « l1-gl-2026-2027 ». Un clic passe par
    // ouvrirClasse() (connexion si besoin, puis page d'accès ou espace de la classe).
    //
    //  - niveau      : niveau et filière, sans l'année (« l1-gl ») ;
    //  - filiere     : son nom, lu en base ;
    //  - court       : « L1 », ou « L1 RT » pour une autre filière que le Génie Logiciel ;
    //  - annee       : année académique affichée ;
    //  - archive     : true dès qu'une année plus récente existe ;
    //  - espaceMigre : true = la classe a son propre espace (acces-l2.html, espace-l2.html...).
    //                  false = ses cours sont dans les pages de matières (L1 2025-2026 seulement).

    const NIVEAUX = {
        l1: { long: "Licence 1", icone: "fa-book-open" },
        l2: { long: "Licence 2", icone: "fa-graduation-cap" },
        l3: { long: "Licence 3", icone: "fa-graduation-cap" },
        m1: { long: "Master 1", icone: "fa-user-graduate" },
        m2: { long: "Master 2", icone: "fa-user-graduate" }
    };

    // Page d'administration : admin-l1.html et admin-l2.html pour le Génie Logiciel,
    // admin-l3-gl-2026-2027.html pour les autres (« rewrites » de vercel.json)
    const pageAdmin = (config) => /^l[12]-gl$/.test(config.niveau)
        ? `admin-${config.niveau.slice(0, 2)}.html?classe=${config.slug}`
        : `admin-${config.slug}.html`;

    const ARCHIVE_2025 = {
        slug: "l1-gl-2025-2026",
        niveau: "l1-gl",
        filiere: "Génie Logiciel",
        libelle: "L1 Génie Logiciel",
        court: "L1",
        long: "Licence 1",
        icone: "fa-box-archive",
        annee: "2025-2026",
        archive: true,
        // Clé gardée par accueil.js pour mémoriser « ton dernier choix » sur la page d'accueil
        cleMemoire: "archive-l1-2025-2026",
        espaceMigre: false
    };

    // Liste de départ : la dernière lue sur cet appareil, sinon celle-ci. La base la met à jour.
    const SLUGS_DE_DEPART = ["l1-gl-2026-2027", "l2-gl-2026-2027"];
    const CLE_CLASSES = "glhubClasses";

    // ligne : { slug, nom } de la base, ou le slug seul (le nom de la filière manque alors,
    // et son sigle le remplace). null si ce n'est pas celui d'une classe.
    const lireClasse = (ligne) => {
        const { slug, nom } = typeof ligne === "string" ? { slug: ligne } : ligne || {};
        const m = /^(l[1-3]|m[12])-([a-z]{2,8})-(\d{4}-\d{4})$/.exec(slug || "");
        if (!m) return null;
        const sigle = m[2].toUpperCase();
        const filiere = nom ? nom.replace(/^(Licence|Master) \d /, "") : sigle === "GL" ? "Génie Logiciel" : sigle;
        return {
            slug: slug,
            niveau: `${m[1]}-${m[2]}`,
            filiere: filiere,
            libelle: `${m[1].toUpperCase()} ${filiere}`,
            court: m[1].toUpperCase() + (sigle === "GL" ? "" : ` ${sigle}`),
            ...NIVEAUX[m[1]],
            annee: m[3],
            archive: false,
            espaceMigre: true,
            gestionParResponsable: true
        };
    };

    // L'année en cours d'abord, puis les archives, la plus récente en premier ; dans une année,
    // du premier au dernier niveau ; dans un niveau, le Génie Logiciel puis les autres filières.
    const construireClasses = (lignes) => {
        const classes = lignes.map(lireClasse).filter((c) => c && c.slug !== ARCHIVE_2025.slug);
        classes.forEach((c) => {
            c.archive = classes.some((autre) => autre.annee > c.annee);
            if (c.archive) {
                c.icone = "fa-box-archive";
                c.cleMemoire = c.slug;
            }
        });
        const autreFiliere = (c) => !c.niveau.endsWith("-gl");
        return classes.concat(ARCHIVE_2025).sort((a, b) =>
            a.archive - b.archive || b.annee.localeCompare(a.annee)
            || a.niveau.slice(0, 2).localeCompare(b.niveau.slice(0, 2))
            || autreFiliere(a) - autreFiliere(b) || a.filiere.localeCompare(b.filiere));
    };

    // Pour le menu et l'accueil : un groupe par niveau (Licence 1, Licence 2...) avec ses filières,
    // puis un seul groupe pour toutes les anciennes promotions.
    const grouper = () => {
        const groupes = new Map();
        CLASSES.forEach((c) => {
            const titre = c.archive ? "Anciennes promotions" : c.long;
            if (!groupes.has(titre)) groupes.set(titre, { titre: titre, annee: c.annee, archive: c.archive, classes: [] });
            groupes.get(titre).classes.push(c);
        });
        return [...groupes.values()];
    };

    const lireClassesRetenues = () => {
        try {
            const lignes = JSON.parse(localStorage.getItem(CLE_CLASSES));
            return Array.isArray(lignes) && lignes.some(lireClasse) ? lignes : SLUGS_DE_DEPART;
        } catch (_) {
            return SLUGS_DE_DEPART;            // stockage bloqué ou illisible
        }
    };

    let CLASSES = construireClasses(lireClassesRetenues());

    // La plus récente de ce niveau
    const classeEnCours = (niveau) => CLASSES.find((c) => c.niveau === niveau) || CLASSES[0];


    // ====================================================
    // DÉTECTION DE LA CLASSE COURANTE
    // ====================================================

    // Dans l'ordre : l'adresse (espace-l1-gl-2026-2027.html), l'ancien « ?classe= » des liens
    // déjà envoyés, puis la classe notée par auth.js avant un passage par Google.

    const CLE_RETOUR = "glhubRetourClasse";

    const nomFichier = window.location.pathname.split("/").pop() || "index.html";

    const lireRetour = () => {
        try {
            const slug = sessionStorage.getItem(CLE_RETOUR);
            sessionStorage.removeItem(CLE_RETOUR);
            return slug;
        } catch (_) {
            return null;                       // stockage bloqué
        }
    };

    const slugRetour = lireRetour();

    const CLE_MA_CLASSE = "glhubMaClasse";

    const lireMaClasse = () => {
        try {
            return localStorage.getItem(CLE_MA_CLASSE);
        } catch (_) {
            return null;                       // stockage bloqué
        }
    };

    const slugDemande =
        (/-([lm]\d-[a-z]+-\d{4}-\d{4})\.html$/.exec(nomFichier) || [])[1] ||
        new URLSearchParams(window.location.search).get("classe") ||
        slugRetour;

    // Sans classe dans l'adresse : sa propre classe de L2 si on la connaît, sinon celle de l'année en cours
    const maClasse = lireClasse(lireMaClasse());

    const configCourante =
        CLASSES.find(c => c.slug === slugDemande) ||
        lireClasse(slugDemande) ||               // classe toute neuve, pas encore retenue sur cet appareil
        (maClasse && maClasse.niveau === NIVEAU_PAR_DEFAUT ? maClasse : classeEnCours(NIVEAU_PAR_DEFAUT));

    // Les pages sont écrites pour la L2 Génie Logiciel : rien à adapter pour ce niveau, quelle que soit l'année
    const parDefaut =
        configCourante.niveau === NIVEAU_PAR_DEFAUT;


    // ====================================================
    // CONSTRUCTION DES URLS
    // ====================================================

    // Chaque classe a ses adresses : espace-l2.html donne espace-l1-gl-2026-2027.html,
    // infos.html donne infos-l1-gl-2026-2027.html. Un seul fichier sert toutes les classes :
    // voir « rewrites » dans vercel.json et pageReelle() dans nav-etudiant.js.

    const url = (page, slug) => PAGES_CLASSE.includes(page)
        ? page.replace(/(-l2)?\.html$/, `-${slug || configCourante.slug}.html`)
        : page;

    const pageCourante = () => window.GLNav ? window.GLNav.pageReelle(nomFichier) : nomFichier;

    // Ancien lien (espace-l2.html, infos.html?classe=...) : on affiche la nouvelle adresse,
    // sans recharger et sans perdre la suite (?matiere=, #td, retour de Google).
    if (PAGES_CLASSE.includes(nomFichier)) {
        const reste = new URLSearchParams(window.location.search);
        reste.delete("classe");
        const suite = reste.toString();
        window.history.replaceState(window.history.state, "",
            url(nomFichier) + (suite ? `?${suite}` : "") + window.location.hash);
    }


    // ====================================================
    // API GLOBALE DES CLASSES
    // ====================================================

    // ----- La classe de l'étudiant -----
    // Les pages de classe la connaissent par leur adresse. Ailleurs (accueil, profil...),
    // on garde la dernière ouverte sur cet appareil, vérifiée avec ses vraies classes.

    const retenirMaClasse = (slug) => {
        try {
            if (slug) localStorage.setItem(CLE_MA_CLASSE, slug);
            else localStorage.removeItem(CLE_MA_CLASSE);
        } catch (_) { /* pas grave : elle sera cherchée à nouveau */ }
        if (window.GLNav) {
            window.GLNav.lierClasse((page) => url(page, slug || configCourante.slug));
        }
    };

    // La base a répondu : on garde la liste, et on prévient les pages qui l'affichent si elle a changé.
    const actualiserClasses = (lignes) => {
        if (!lignes.some(lireClasse)) return;
        const resume = () => CLASSES.map((c) => c.slug + c.libelle).join();
        const avant = resume();
        CLASSES = construireClasses(lignes);
        try {
            localStorage.setItem(CLE_CLASSES, JSON.stringify(lignes.map(({ slug, nom }) => ({ slug, nom }))));
        } catch (_) { /* pas grave : la base sera relue à la prochaine page */ }
        if (resume() !== avant) {
            document.dispatchEvent(new CustomEvent("gl:classes"));
        }
    };

    // Les classes dont il est membre (toutes pour l'administrateur). S'il y en a plusieurs : celle
    // de l'année en cours, la dernière ouverte en premier ; une archive seulement s'il n'a rien d'autre.
    // Donne { ...config, id, role } ou null s'il n'a pas de classe.
    // La protection reste en base (RLS) : ici on choisit seulement quoi afficher.
    const trouverMaClasse = async (idUtilisateur, slugVoulu) => {
        const [membre, admin, classes] = await Promise.all([
            supabaseClient.from("membres_classe").select("classe_id, role").eq("user_id", idUtilisateur),
            supabaseClient.from("admins").select("user_id").eq("user_id", idUtilisateur).maybeSingle(),
            supabaseClient.from("classes").select("id, slug, nom")
        ]);
        const erreur = membre.error || admin.error || classes.error;
        if (erreur) throw erreur;
        actualiserClasses(classes.data);

        const roles = new Map(membre.data.map((m) => [m.classe_id, m.role]));
        const possibles = CLASSES
            .filter((config) => config.espaceMigre)
            .map((config) => ({ config, ligne: classes.data.find((c) => c.slug === config.slug) }))
            .filter(({ ligne }) => ligne && (admin.data || roles.has(ligne.id)));

        let choisie;
        if (slugVoulu) {
            choisie = possibles.find(({ config }) => config.slug === slugVoulu);
        } else {
            const derniere = lireMaClasse();
            const choisir = (liste) => liste.find(({ config }) => config.slug === derniere)
                || liste.find(({ ligne }) => roles.has(ligne.id))
                || liste.find(({ config }) => config.niveau === NIVEAU_PAR_DEFAUT)
                || liste[0];
            choisie = choisir(possibles.filter(({ config }) => !config.archive))
                || choisir(possibles.filter(({ config }) => config.archive));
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

        // La liste complète : année en cours, puis archives. Elle peut changer quand la base
        // répond : l'événement « gl:classes » le signale.
        get toutesAvecArchives() { return CLASSES; },
        get groupes() { return grouper(); }

    });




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
            ouvrirClasse(classeEnCours(NIVEAU_PAR_DEFAUT).slug, evenement),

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
    // La liste dépliée sous « Classes », dans la barre latérale (créée par nav-etudiant.js).

    const declencheur =
        document.querySelector("#declencheurClasses");

    const sousMenu =
        document.querySelector("#sousMenuClasses");

    // Les 5 matières (cartes de l'accueil ; mêmes pages que dans l1-2025-2026.html).

    const MATIERES = [
        { nom: "Langage C",              page: "langageC.html",        icone: "fa-solid fa-bug" },
        { nom: "Système d'Exploitation", page: "systemedExploitation.html", icone: "fa-brands fa-windows" },
        { nom: "Technologie Web",        page: "technologieWeb.html",  icone: "fa-solid fa-laptop-code" },
        { nom: "Base de Données",        page: "basedeDonnees.html",   icone: "fa-solid fa-database" },
        { nom: "Algorithme",             page: "algo.html",            icone: "fa-solid fa-brain" }
    ];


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

    // Lien d'une classe : même construction partout.
    const creerLienClasse = (config) => {

        const lien = document.createElement("a");

        // Le href sert au clic droit / ouverture dans un nouvel onglet.
        lien.href = config.espaceMigre === false
            ? PAGE_ARCHIVE
            : url(PAGE_ACCES, config.slug);

        lien.addEventListener("click", (evenement) => {

            fermerMenu();

            ouvrirEntree(config, evenement);
        });

        // Mise en valeur de la classe dont on est en train de regarder la page.
        if (
            config.espaceMigre === false
                ? pageCourante() === PAGE_ARCHIVE
                : PAGES_CLASSE.includes(pageCourante()) &&
                  config.slug === configCourante.slug
        ) {
            lien.setAttribute("aria-current", "page");
        }

        return lien;
    };


    const construireMenus = () => {

        if (!sousMenu) {
            return;
        }

        // Un titre par niveau, puis une ligne par filière

        sousMenu.replaceChildren(...grouper().map((groupe) => {

            const titre = creerTexte("p", "nav-gl-niveau", groupe.titre);
            const liste = document.createElement("ul");

            liste.setAttribute("aria-label", groupe.titre);
            liste.append(...groupe.classes.map(creerLigneClasse));

            const bloc = document.createElement("div");
            bloc.append(titre, liste);
            return bloc;
        }));
    };

    const creerLigneClasse = (config) => {

        const lien = creerLienClasse(config);

        const texte = document.createElement("span");
        texte.className = "nav-gl-classe";

        texte.append(
            creerTexte("span", "", config.archive ? config.libelle : config.filiere),
            creerTexte("span", "nav-gl-classe-annee", config.annee)
        );

        lien.append(creerIcone(config.icone), texte);

        // « Gratuit » : seulement la L1 2025-2026, ouverte à tout compte connecté
        if (!config.espaceMigre) {
            lien.appendChild(creerEtiquette());
        }

        const item = document.createElement("li");
        item.appendChild(lien);
        return item;
    };


    // On construit tout de suite (le menu marche même sans réseau), puis la base complète.

    construireMenus();
    document.addEventListener("gl:classes", construireMenus);

    supabaseClient.from("classes").select("slug, nom").then(({ data, error }) => {
        if (error) console.warn("[GL HUB] Classes : lecture de la table impossible.", error);
        else actualiserClasses(data);
    });


    // ----- Ouverture, fermeture et clavier de la liste -----

    if (declencheur && sousMenu) {

        declencheur.addEventListener("click", () => {

            if (sousMenu.hidden) {
                ouvrirMenu();
            } else {
                fermerMenu();
            }
        });

        // Flèche bas : ouvre la liste et va sur le premier lien.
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
            slug = classeEnCours(NIVEAU_PAR_DEFAUT).slug;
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
        retenirMaClasse(maClasse ? maClasse.slug : null);

        // Première visite sur cet appareil : on cherche sa classe une fois (l'accueil le fait déjà)
        supabaseClient.auth.onAuthStateChange((evenement, session) => {
            if (evenement === "SIGNED_OUT") {
                retenirMaClasse(null);
            } else if (session && !lireMaClasse() && !document.querySelector("#tableauBord")) {
                setTimeout(() => trouverMaClasse(session.user.id).catch((e) => console.warn("Menu :", e)), 0);
            }
        });
    }

    // ====================================================
    // RÉSERVÉ AUX MEMBRES : « Offre-moi un café »
    // ====================================================

    // Affiché aux personnes acceptées dans au moins une classe, et à l'administrateur. La réponse
    // est gardée le temps de la visite. Simple affichage : le numéro est protégé en base.

    const CLE_MEMBRE = "glhubMembre";

    const montrerAuxMembres = (oui) =>
        document.querySelectorAll("[data-pour-membres]").forEach((e) => { e.hidden = !oui; });

    const verifierMembre = async (idUtilisateur) => {
        try {
            if (sessionStorage.getItem(CLE_MEMBRE) === idUtilisateur) return montrerAuxMembres(true);
        } catch (_) { /* stockage bloqué : on demande à la base */ }

        const [membre, admin] = await Promise.all([
            supabaseClient.from("membres_classe").select("classe_id").eq("user_id", idUtilisateur).limit(1),
            supabaseClient.from("admins").select("user_id").eq("user_id", idUtilisateur).maybeSingle()
        ]);
        const oui = Boolean((membre.data && membre.data.length) || admin.data);
        montrerAuxMembres(oui);
        try {
            if (oui) sessionStorage.setItem(CLE_MEMBRE, idUtilisateur);
        } catch (_) { /* pas grave */ }
    };

    supabaseClient.auth.onAuthStateChange((evenement, session) => {
        if (session) {
            setTimeout(() => verifierMembre(session.user.id).catch((e) => console.warn("Menu :", e)), 0);
        } else {
            montrerAuxMembres(false);
            try { sessionStorage.removeItem(CLE_MEMBRE); } catch (_) { /* pas grave */ }
        }
    });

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


            // Adapter les liens internes à la classe.

            if (PAGES_CLASSE.includes(href)) {

                lien.setAttribute(
                    "href",
                    url(href)
                );

            } else if (href === "admin-l2.html") {

                // Le lien « Administration » mène à la page d'administration de CETTE classe.

                lien.setAttribute(
                    "href",
                    pageAdmin(configCourante)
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


        // « L2 RT » contient déjà « L2 » : un texte adapté ne doit pas l'être une seconde fois
        const suite = [configCourante.filiere, configCourante.court.slice(3)].filter(Boolean)
            .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
        const l2 = configCourante.court.startsWith("L2")
            ? new RegExp(`\\bL2\\b(?! (?:${suite}))`, "g")
            : /\bL2\b/g;

        const remplacer = (texte) => {

            let resultat = texte

                .replace(/\bL2 Génie Logiciel/g, () => configCourante.libelle)

                .replace(l2, configCourante.court)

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

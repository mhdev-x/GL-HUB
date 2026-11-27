// ========================================================
// CLASSES - menu "Classes" et adaptation des pages d'espace de classe
//
//  1. Le menu "Classes" est construit ici (L1, L2, archive), pour ne pas
//     avoir à modifier toutes les pages HTML.
//  2. window.GLClasse indique la classe de la page courante, lue dans
//     l'adresse (?classe=l1-gl-2026-2027). Sans paramètre : la L2, donc les
//     adresses actuelles de la L2 continuent de fonctionner.
//  3. Sur une page d'une autre classe que la L2, le script adapte
//     automatiquement les liens (ajout de ?classe=...), les textes
//     ("L2" devient "L1") et masque la discussion si la classe n'en a pas.
//
// Pour ajouter une classe plus tard : une ligne dans CLASSES ci-dessous
// (et la ligne correspondante dans la table "classes" de Supabase).
//
// La vraie protection est en base (RLS) : ce fichier ne fait que diriger
// l'utilisateur vers la bonne page et adapter l'affichage.
// ========================================================
(function () {

    let SLUG_PAR_DEFAUT = "l2-gl-2026-2027";
    let CLE_REPRISE = "glhubReprendreClasse";
    let PAGE_ACCES = "acces-l2.html";
    let PAGE_ESPACE = "espace-l2.html";
    let PAGE_GESTION = "gestion-classe.html";

    // Pages qui dépendent de la classe : leurs liens reçoivent ?classe=... hors L2
    let PAGES_CLASSE = [
        "acces-l2.html", "espace-l2.html", "responsable-l2.html",
        "emploi-du-temps-l2.html", "discussion-l2.html", "gestion-classe.html"
    ];

    let CLASSES = [
        {
            slug: "l1-gl-2026-2027",
            libelle: "L1 Génie Logiciel",
            court: "L1",
            long: "Licence 1",
            icone: "fa-book-open",
            discussion: false,
            gestionParResponsable: true
        },
        {
            slug: "l2-gl-2026-2027",
            libelle: "L2 Génie Logiciel",
            court: "L2",
            long: "Licence 2",
            icone: "fa-graduation-cap",
            discussion: true,
            gestionParResponsable: false
        }
    ];

    // ---------- Classe de la page courante ----------
    let slugDemande = new URLSearchParams(window.location.search).get("classe");
    let configCourante = CLASSES.find(c => c.slug === slugDemande)
        || CLASSES.find(c => c.slug === SLUG_PAR_DEFAUT);
    let parDefaut = configCourante.slug === SLUG_PAR_DEFAUT;

    // Adresse d'une page de classe : la L2 garde ses adresses d'origine
    let url = (page, slug) => {
        let cible = slug || configCourante.slug;
        return cible === SLUG_PAR_DEFAUT ? page : `${page}?classe=${encodeURIComponent(cible)}`;
    };

    window.GLClasse = Object.freeze({
        slug: configCourante.slug,
        config: configCourante,
        parDefaut: parDefaut,
        url: url,
        toutes: CLASSES
    });

    let pageCourante = () => window.location.pathname.split("/").pop() || "index.html";

    // ---------- Où envoyer l'utilisateur pour une classe ? ----------
    let destination = async (slug, utilisateur) => {
        try {
            let { data: classe, error: erreurClasse } = await supabaseClient
                .from("classes").select("id").eq("slug", slug).maybeSingle();
            if (erreurClasse || !classe) return url(PAGE_ACCES, slug);

            let [reponseMembre, reponseAdmin] = await Promise.all([
                supabaseClient.from("membres_classe").select("role")
                    .eq("classe_id", classe.id).eq("user_id", utilisateur.id).maybeSingle(),
                supabaseClient.from("admins").select("user_id")
                    .eq("user_id", utilisateur.id).maybeSingle()
            ]);
            if (reponseMembre.data || reponseAdmin.data) return url(PAGE_ESPACE, slug);
            return url(PAGE_ACCES, slug);
        } catch (e) {
            console.error("Menu Classes :", e);
            return url(PAGE_ACCES, slug);
        }
    };

    let ouvrirClasse = async (slug, evenement) => {
        if (evenement && evenement.preventDefault) evenement.preventDefault();

        let { data } = await supabaseClient.auth.getSession();
        if (!data.session) {
            if (window.ouvrirModaleAuth) {
                // Après la connexion, on reprend le chemin vers cette classe automatiquement
                try { sessionStorage.setItem(CLE_REPRISE, slug); } catch (_) { /* stockage bloqué : tant pis */ }
                window.ouvrirModaleAuth();
            } else {
                window.location.href = url(PAGE_ACCES, slug);
            }
            return;
        }
        window.location.href = await destination(slug, data.session.user);
    };

    // L'archive (ex "L1") : le panneau des matières
    let ouvrirArchive = () => {
        let boutonMatieres = document.querySelector("#boutonMatieres");
        if (boutonMatieres) boutonMatieres.click();
    };

    // Noms conservés pour les scripts qui les utiliseraient déjà
    window.GLClasses = Object.freeze({
        ouvrirL2: (evenement) => ouvrirClasse(SLUG_PAR_DEFAUT, evenement),
        ouvrirL1: ouvrirArchive,
        ouvrirClasse: ouvrirClasse,
        ouvrirArchive: ouvrirArchive
    });

    // ---------- Construction du menu ----------
    let creerIcone = (classes) => {
        let i = document.createElement("i");
        i.className = `fa-solid ${classes}`;
        return i;
    };

    let declencheur = document.querySelector("#declencheurClasses");
    let sousMenu = document.querySelector("#sousMenuClasses");

    if (declencheur && sousMenu) {
        let elementsMenu = CLASSES.map(cfg => {
            let li = document.createElement("li");
            let lien = document.createElement("a");
            lien.id = `choix-${cfg.slug}`;
            lien.href = url(PAGE_ACCES, cfg.slug);
            lien.append(creerIcone(cfg.icone), cfg.libelle);
            lien.addEventListener("click", (e) => { fermerMenu(); ouvrirClasse(cfg.slug, e); });
            li.appendChild(lien);
            return li;
        });

        let liArchive = document.createElement("li");
        let boutonArchive = document.createElement("button");
        boutonArchive.type = "button";
        boutonArchive.id = "choixArchive";
        boutonArchive.append(creerIcone("fa-box-archive"), "Archive L1 2025-2026");
        boutonArchive.addEventListener("click", () => { fermerMenu(); ouvrirArchive(); });
        liArchive.appendChild(boutonArchive);

        sousMenu.replaceChildren(...elementsMenu, liArchive);

        // ---------- Menu déroulant ----------
        let ouvrirMenu = () => {
            sousMenu.hidden = false;
            declencheur.setAttribute("aria-expanded", "true");
        };
        function fermerMenu() {
            sousMenu.hidden = true;
            declencheur.setAttribute("aria-expanded", "false");
        }
        let basculerMenu = () => (sousMenu.hidden ? ouvrirMenu() : fermerMenu());

        declencheur.addEventListener("click", basculerMenu);
        declencheur.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                e.preventDefault();
                ouvrirMenu();
                let premier = sousMenu.querySelector("button, a");
                if (premier) premier.focus();
            } else if (e.key === "Escape") {
                fermerMenu();
            }
        });

        sousMenu.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                fermerMenu();
                declencheur.focus();
                return;
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                let elements = Array.from(sousMenu.querySelectorAll("button, a"));
                let index = elements.indexOf(document.activeElement);
                let suivant = e.key === "ArrowDown" ? index + 1 : index - 1;
                elements[(suivant + elements.length) % elements.length].focus();
            }
        });

        document.addEventListener("click", (e) => {
            if (!sousMenu.hidden && !e.target.closest(".menu-classes")) fermerMenu();
        });
    }

    // ---------- Reprise après connexion (fenêtre de connexion ou retour de Google) ----------
    let reprendreSiDemande = async (session) => {
        let slug = null;
        try { slug = sessionStorage.getItem(CLE_REPRISE); } catch (_) { return; }
        if (!slug || !session) return;
        try { sessionStorage.removeItem(CLE_REPRISE); } catch (_) { /* rien */ }
        if (!CLASSES.some(c => c.slug === slug)) slug = SLUG_PAR_DEFAUT;
        window.location.href = await destination(slug, session.user);
    };

    supabaseClient.auth.onAuthStateChange((evenement, session) => {
        if (evenement === "SIGNED_IN" || evenement === "INITIAL_SESSION") {
            // setTimeout : on n'appelle pas Supabase pendant le callback d'authentification
            setTimeout(() => reprendreSiDemande(session), 0);
        }
    });

    // =====================================================================
    // ADAPTATION DES PAGES D'ESPACE DE CLASSE
    // =====================================================================
    let main = document.querySelector("main");
    let page = pageCourante();
    let estPageClasse = PAGES_CLASSE.includes(page);

    // Une classe sans discussion : on ne reste pas sur la page de discussion
    if (page === "discussion-l2.html" && configCourante.discussion === false) {
        window.location.replace(url(PAGE_ESPACE));
        return;
    }

    // Textes propres au fonctionnement d'une classe gérée par son responsable
    let CORRECTIONS_RESPONSABLE = [
        ["L'administrateur compare ton numéro WhatsApp", "Le responsable de ta classe compare ton numéro WhatsApp"],
        ["seul l'administrateur peut le voir", "seuls le responsable de ta classe et l'administrateur peuvent le voir"],
        ["l'administrateur la vérifiera", "le responsable de la classe la vérifiera"],
        ["Demande à l'administrateur d'en ajouter.", "Ajoute-en depuis la page « Gérer la classe »."]
    ];

    // Contenus saisis par les utilisateurs : jamais modifiés
    let SAUF_TEXTES = "#grilleRessources, #listeMessages, #grilleSemaine, #listeMesDepots, #filtresMatieres, #filtresCategories, input, textarea, select, option, script, style";

    let adapterLiens = () => {
        document.querySelectorAll("a[href]").forEach(lien => {
            let href = lien.getAttribute("href");
            if (!href || href.includes("?") || href.includes("#") || /^[a-z]+:/i.test(href)) return;

            if (href === "discussion-l2.html" && configCourante.discussion === false) {
                lien.hidden = true;
                lien.style.display = "none";
                return;
            }
            if (parDefaut) return;

            if (PAGES_CLASSE.includes(href)) {
                lien.setAttribute("href", url(href));
            } else if (href === "admin-l2.html") {
                // L'admin gère les autres classes depuis la page de gestion
                lien.setAttribute("href", url(PAGE_GESTION));
            }
        });
    };

    let adapterTextes = () => {
        if (parDefaut || !main) return;

        let remplacer = (texte) => {
            let resultat = texte
                .replace(/\bL2\b/g, configCourante.court)
                .replace(/Licence 2/g, configCourante.long);
            if (configCourante.gestionParResponsable) {
                CORRECTIONS_RESPONSABLE.forEach(([ancien, nouveau]) => {
                    resultat = resultat.split(ancien).join(nouveau);
                });
            }
            return resultat;
        };

        let marche = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
        let noeud;
        while ((noeud = marche.nextNode())) {
            let parent = noeud.parentElement;
            if (!parent || parent.closest(SAUF_TEXTES)) continue;
            let nouveau = remplacer(noeud.nodeValue);
            if (nouveau !== noeud.nodeValue) noeud.nodeValue = nouveau;
        }

        let titre = remplacer(document.title);
        if (titre !== document.title) document.title = titre;
    };

    // Accès rapide à la page de gestion, visible seulement pour ceux qui voient
    // le lien d'origine (responsable ou admin) : on recopie son état "hidden"
    let ajouterRaccourcisGestion = () => {
        if (!estPageClasse || page === PAGE_GESTION) return;

        let fabriquer = (classes, texte) => {
            let lien = document.createElement("a");
            lien.id = "lienGestion";
            lien.href = url(PAGE_GESTION);
            lien.className = classes;
            lien.append(creerIcone("fa-user-gear"), texte);
            return lien;
        };

        if (page === "responsable-l2.html") {
            let zone = document.querySelector("#vueResponsable");
            if (zone && !document.querySelector("#lienGestion")) {
                let lien = fabriquer("bouton-accent bouton-clair bouton-lien", "Gérer les demandes, les membres et les matières");
                lien.style.marginBottom = "16px";
                zone.insertBefore(lien, zone.firstChild);
            }
            return;
        }

        let selecteurSource = page === "acces-l2.html" ? "#lienResponsable"
            : page === "espace-l2.html" ? "#lienDeposer" : null;
        let source = selecteurSource ? document.querySelector(selecteurSource) : null;
        if (!source || document.querySelector("#lienGestion")) return;

        let copie = fabriquer(source.className, "Gérer la classe");
        copie.hidden = source.hidden;
        source.insertAdjacentElement("afterend", copie);
        new MutationObserver(() => { copie.hidden = source.hidden; })
            .observe(source, { attributes: true, attributeFilter: ["hidden"] });
    };

    let adapterTout = () => {
        adapterLiens();
        adapterTextes();
    };

    if (estPageClasse && main) {
        ajouterRaccourcisGestion();
        adapterTout();

        // Les pages construisent leur contenu après le chargement : on adapte aussi ce qui arrive ensuite
        let planifie = false;
        let observateur = new MutationObserver(() => {
            if (planifie) return;
            planifie = true;
            requestAnimationFrame(() => {
                planifie = false;
                observateur.disconnect();
                adapterTout();
                observateur.observe(main, { childList: true, subtree: true, characterData: true });
            });
        });
        observateur.observe(main, { childList: true, subtree: true, characterData: true });
    }
})();
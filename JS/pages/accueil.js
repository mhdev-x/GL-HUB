// ========================================================
// ACCUEIL GL HUB
// Construit les cartes de la page d'accueil à partir de la configuration
// centralisée exposée par classes-nav.js (window.GLClasse).
//
// TOUTES les classes passent par le même constructeur de carte, y compris
// l'archive L1 2025-2026 : même mise en page, même bouton, même comportement
// de clic que dans le menu Classes (window.GLClasses.ouvrirEntree).
// Seule différence tant que ses cours restent dans les pages de matières
// (espaceMigre: false dans classes-nav.js) : sa carte affiche la liste des matières.
//
// Les éléments HTML sont créés avec createElement() et textContent.
// ========================================================
document.addEventListener("DOMContentLoaded", () => {

    const conteneur = document.querySelector("#cartesClasses");

    if (!conteneur) return;


    // ====================================================
    // OUTILS DE CRÉATION DES ÉLÉMENTS
    // ====================================================

    const creer = (balise, classe, texte) => {

        const element = document.createElement(balise);

        if (classe) {
            element.className = classe;
        }

        if (texte !== undefined) {
            element.textContent = texte;
        }

        return element;
    };

    const creerIcone = (nom) => {

        const icone = document.createElement("i");

        icone.className = `fa-solid ${nom || "fa-book-open"}`;
        icone.setAttribute("aria-hidden", "true");

        return icone;
    };

    // Extrait l'année académique depuis le slug.
    // Exemple : l2-gl-2026-2027 → 2026–2027
    const anneeDepuisSlug = (slug) => {

        const correspondance = String(slug || "")
            .match(/(20\d{2})-(20\d{2})$/);

        return correspondance
            ? `${correspondance[1]}–${correspondance[2]}`
            : "Promotion en cours";
    };

    // Année affichée sur la carte : celle de la configuration ("2026-2027" devient "2026–2027").
    const anneeAffichee = (config) =>
        config.annee
            ? String(config.annee).replace("-", "–")
            : anneeDepuisSlug(config.slug);

    // ====================================================
    // CARTE D'UNE CLASSE (active ou archive)
    // ====================================================

    const creerCarte = (config) => {

        const estArchive = config.archive === true;

        // Archive dont les cours sont encore dans les pages de matières
        // (espaceMigre: false) : on affiche en plus la liste des matières.
        const coursDansLesMatieres = config.espaceMigre === false;

        const carte = creer(
            "article",
            estArchive ? "carte-niveau carte-archive" : "carte-niveau"
        );

        // niveau.js se sert de data-niveau pour mémoriser « Ton dernier choix ».
        carte.dataset.niveau = config.cleMemoire || config.court || config.slug;
        carte.dataset.type = estArchive ? "archive" : "classe";
        carte.dataset.slug = config.slug;


        if (estArchive) {

            // Badge de l'ancienne promotion.
            carte.append(
                creer("span", "badge-archive", "Ancienne promotion · Gratuit")
            );

        } else {

            // Badge du dernier espace consulté.
            const badge = creer("span", "badge-dernier-choix");

            badge.hidden = true;

            badge.append(
                creerIcone("fa-clock-rotate-left"),
                document.createTextNode("Ton dernier choix")
            );

            carte.append(badge);
        }


        // Année académique et nom de la classe.
        carte.append(
            creer("p", "etiquette-promotion", anneeAffichee(config))
        );

        carte.append(
            creer("h3", "", config.libelle || "Espace de classe")
        );


        // Contenu de la carte.
        const contenu = creer("div", "contenu-niveau");

        contenu.append(
            creer(
                "p",
                "description-espace-classe",
                estArchive
                    ? "Les cours de l'ancienne promotion, ouverts à tout compte connecté."
                    : "Cours, TD et emploi du temps. L'accès se fait sur demande."
            )
        );


        if (coursDansLesMatieres) {

            // Même liste que le menu Classes : une seule source, classes-nav.js.
            const matieres = window.GLClasses ? window.GLClasses.matieresArchive() : [];

            if (matieres.length > 0) {

                const liste = creer("ul", "liens-matieres-l1");

                liste.setAttribute(
                    "aria-label",
                    `Matières de ${config.libelle} ${anneeAffichee(config)}`
                );

                matieres.forEach((source) => {

                    const item = document.createElement("li");

                    const lien = creer(
                        "a",
                        "",
                        source.nom
                    );

                    lien.href = source.page;

                    item.append(lien);
                    liste.append(item);
                });

                contenu.append(liste);
            }

        }

        carte.append(contenu);


        // Bouton d'accès : même texte et même comportement pour toutes les classes.
        const bouton = creer(
            "button",
            "bouton-gl bouton-niveau",
            estArchive ? "Voir les cours" : `Ouvrir la ${config.court}`
        );

        bouton.type = "button";

        bouton.addEventListener("click", (evenement) => {

            if (
                window.GLClasses &&
                typeof window.GLClasses.ouvrirEntree === "function"
            ) {
                window.GLClasses.ouvrirEntree(config, evenement);

            } else if (coursDansLesMatieres) {

                // Repli : la page des matières.
                window.location.href = "l1-2025-2026.html";

            } else {

                window.location.href =
                    `acces-l2.html?classe=${encodeURIComponent(config.slug)}`;
            }
        });

        carte.append(bouton);

        return carte;
    };


    // ====================================================
    // CHARGEMENT DES CLASSES
    // ====================================================

    // La liste complète (archives comprises) ; à défaut, les classes de l'année en cours.
    const toutes =
        window.GLClasse &&
        Array.isArray(window.GLClasse.toutesAvecArchives)
            ? window.GLClasse.toutesAvecArchives
            : (
                window.GLClasse && Array.isArray(window.GLClasse.toutes)
                    ? window.GLClasse.toutes
                    : []
            );

    const classes = toutes.filter((config) => config && config.slug);

    // Les classes de l'année en cours d'abord, les archives ensuite.
    const classesActives = classes.filter((config) => !config.archive);
    const classesArchives = classes.filter((config) => config.archive);


    // Nettoyage du conteneur avant affichage.
    conteneur.replaceChildren();

    if (classes.length === 0) {

        conteneur.append(
            creer(
                "p",
                "message-chargement",
                "Les espaces de classe ne sont pas disponibles pour le moment. Réessaie ultérieurement."
            )
        );

    } else {

        classesActives.concat(classesArchives).forEach((config) => {
            conteneur.append(creerCarte(config));
        });
    }

});

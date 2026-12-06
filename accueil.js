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

    // Ajoute une fonctionnalité dans la liste d'une carte.
    const ajouterFonction = (liste, icone, titre, description = "") => {

        const item = document.createElement("li");

        item.append(creerIcone(icone));

        const texte = document.createElement("span");

        texte.append(creer("strong", "", titre));

        if (description) {
            texte.append(
                document.createTextNode(` : ${description}`)
            );
        }

        item.append(texte);
        liste.append(item);
    };


    // ====================================================
    // CARTE D'UNE CLASSE (active ou archive)
    // ====================================================

    const creerCarte = (config) => {

        const estArchive = config.archive === true;

        // Archive dont les cours sont encore dans les pages de matières
        // (espaceMigre: false) : on affiche la liste des matières à la place des fonctionnalités.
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


        // Icône de la classe.
        const icone = creer("div", "icone-niveau");

        icone.append(creerIcone(config.icone));

        carte.append(icone);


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
                    ? "Consulte les supports de l'ancienne promotion de L1. Les ressources sont gratuites pour tout compte connecté."
                    : "Retrouve l'espace de ta promotion et les services mis à disposition de ses membres. L'accès est soumis aux modalités de validation de cette classe."
            )
        );


        if (coursDansLesMatieres) {

            // Récupération des matières depuis le panneau principal.
            // Cela évite de maintenir deux listes différentes.
            const matieres = Array.from(
                document.querySelectorAll("#listeMatieres a[href]")
            );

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
                        source.textContent.trim()
                    );

                    lien.href = source.getAttribute("href");

                    item.append(lien);
                    liste.append(item);
                });

                contenu.append(liste);
            }

        } else {

            const liste = creer("ul", "fonctions-classe");

            // Fonctionnalité commune à toutes les classes.
            ajouterFonction(
                liste,
                "fa-folder-open",
                "Ressources pédagogiques",
                "supports organisés pour la classe"
            );

            // Emploi du temps (propriété emploiDuTemps de la configuration).
            if (config.emploiDuTemps || config.court === "l2") {
                ajouterFonction(
                    liste,
                    "fa-calendar-days",
                    "Emploi du temps",
                    "informations et changements de cours"
                );
            }

            // Accès encadré par un responsable.
            if (config.gestionParResponsable) {
                ajouterFonction(
                    liste,
                    "fa-user-check",
                    "Accès encadré",
                    "demandes et membres gérés par le responsable"
                );
            }

            contenu.append(liste);
        }

        carte.append(contenu);


        // Bouton d'accès : même texte et même comportement pour toutes les classes.
        const bouton = creer(
            "button",
            "bouton-accent bouton-niveau",
            "Accéder à cet espace"
        );

        bouton.type = "button";

        bouton.addEventListener("click", (evenement) => {

            if (
                window.GLClasses &&
                typeof window.GLClasses.ouvrirEntree === "function"
            ) {
                window.GLClasses.ouvrirEntree(config, evenement);

            } else if (coursDansLesMatieres) {

                // Repli : ouvrir le panneau des matières.
                const boutonMatieres =
                    document.querySelector("#boutonMatieres");

                if (boutonMatieres) {
                    boutonMatieres.click();
                }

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
                "message-classes-indisponibles",
                "Les espaces de classe ne sont pas disponibles pour le moment. Réessaie ultérieurement."
            )
        );

    } else {

        classesActives.concat(classesArchives).forEach((config) => {
            conteneur.append(creerCarte(config));
        });
    }


    // ====================================================
    // MISE À JOUR DES STATISTIQUES
    // ====================================================

    const statClasses =
        document.querySelector("#statClasses");

    if (statClasses) {
        statClasses.textContent = String(classesActives.length);
    }

    const statArchives =
        document.querySelector("#statArchives");

    if (statArchives) {
        statArchives.textContent = String(classesArchives.length);
    }
});

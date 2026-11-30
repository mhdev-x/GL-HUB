
// ========================================================
// ACCUEIL GL HUB
// Construit les cartes à partir de la configuration centralisée
// exposée par classes-nav.js (window.GLClasse.toutes).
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
    // CARTE D'UNE CLASSE ACTIVE
    // ====================================================

    const creerCarteClasse = (config) => {

        const carte = creer("article", "carte-niveau");

        carte.dataset.niveau = config.court || config.slug;
        carte.dataset.type = "classe";
        carte.dataset.slug = config.slug;

        // Badge du dernier espace consulté.

        const badge = creer("span", "badge-dernier-choix");

        badge.hidden = true;

        badge.append(
            creerIcone("fa-clock-rotate-left"),
            document.createTextNode("Ton dernier choix")
        );

        carte.append(badge);

        // Icône de la classe.

        const icone = creer("div", "icone-niveau");

        icone.append(creerIcone(config.icone));

        carte.append(icone);

        // Année académique et nom de la classe.

        carte.append(
            creer(
                "p",
                "etiquette-promotion",
                anneeDepuisSlug(config.slug)
            )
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
                "Retrouve l'espace de ta promotion et les services mis à disposition de ses membres. L'accès est soumis aux modalités de validation de cette classe."
            )
        );

        const liste = creer("ul", "fonctions-classe");

        // Fonctionnalité commune à toutes les classes.

        ajouterFonction(
            liste,
            "fa-folder-open",
            "Ressources pédagogiques",
            "supports organisés pour la classe"
        );

        // Emploi du temps.
        // La propriété emploiDuTemps doit être définie dans
        // la configuration de la classe lorsque cette fonction
        // est disponible.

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
        carte.append(contenu);

        // Bouton d'accès à la classe.

        const bouton = creer(
            "button",
            "bouton-accent bouton-niveau",
            "Accéder à cet espace"
        );

        bouton.type = "button";

        bouton.addEventListener("click", (evenement) => {

            if (
                window.GLClasses &&
                typeof window.GLClasses.ouvrirClasse === "function"
            ) {

                window.GLClasses.ouvrirClasse(
                    config.slug,
                    evenement
                );

            } else {

                window.location.href =
                    `acces-l2.html?classe=${encodeURIComponent(config.slug)}`;
            }
        });

        carte.append(bouton);

        return carte;
    };


    // ====================================================
    // CARTE DE L'ARCHIVE PÉDAGOGIQUE
    // ====================================================

    const creerCarteArchive = () => {

        const carte = creer(
            "article",
            "carte-niveau carte-archive"
        );

        carte.dataset.niveau = "archive-l1-2025-2026";
        carte.dataset.type = "archive";

        // Badge archive.

        carte.append(
            creer(
                "span",
                "badge-archive",
                "Ancienne promotion"
            )
        );

        // Icône.

        const icone = creer("div", "icone-niveau");

        icone.append(creerIcone("fa-box-archive"));

        carte.append(icone);

        // Informations de l'archive.

        carte.append(
            creer(
                "p",
                "etiquette-promotion",
                "Année académique 2025–2026"
            )
        );

        carte.append(
            creer(
                "h3",
                "",
                "Archive pédagogique - L1"
            )
        );

        const contenu = creer("div", "contenu-niveau");

        contenu.append(
            creer(
                "p",
                "description-espace-classe",
                "Consulte les supports de l'ancienne promotion de L1. Les ressources et leurs conditions d'accès sont présentées dans l'espace dédié."
            )
        );

        // Récupération des matières depuis le panneau principal.
        // Cela évite de maintenir deux listes différentes.

        const matieres = Array.from(
            document.querySelectorAll("#listeMatieres a[href]")
        );

        if (matieres.length > 0) {

            const liste = creer("ul", "liens-matieres-l1");

            liste.setAttribute(
                "aria-label",
                "Matières de l'archive L1"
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

        carte.append(contenu);

        // Bouton de consultation.

        const bouton = creer(
            "button",
            "bouton-accent bouton-niveau",
            "Consulter l'archive"
        );

        bouton.type = "button";

        bouton.addEventListener("click", () => {

            const boutonMatieres =
                document.querySelector("#boutonMatieres");

            if (boutonMatieres) {
                boutonMatieres.click();
            }
        });

        carte.append(bouton);

        return carte;
    };


    // ====================================================
    // CHARGEMENT DES CLASSES
    // ====================================================

    const classes =
        window.GLClasse &&
        Array.isArray(window.GLClasse.toutes)
            ? window.GLClasse.toutes
            : [];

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

        classes.forEach((config) => {

            if (!config || !config.slug) return;

            conteneur.append(
                creerCarteClasse(config)
            );
        });
    }


    // ====================================================
    // AJOUT DE L'ARCHIVE HISTORIQUE
    // ====================================================

    // L'archive reste indépendante des classes actives.

    conteneur.append(
        creerCarteArchive()
    );


    // ====================================================
    // MISE À JOUR DES STATISTIQUES
    // ====================================================

    const statClasses =
        document.querySelector("#statClasses");

    if (statClasses) {

        const nombreClasses = classes.filter(
            (config) => config && config.slug
        ).length;

        statClasses.textContent = String(nombreClasses);
    }

    const statArchives =
        document.querySelector("#statArchives");

    if (statArchives) {
        statArchives.textContent = "1";
    }

});

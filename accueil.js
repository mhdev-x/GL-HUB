// ========================================================
// ACCUEIL GL HUB
// Construit les cartes à partir de la configuration centralisée
// exposée par classes-nav.js (window.GLClasse.toutes).
// Le contenu injecté est créé avec textContent / createElement.
// ========================================================
document.addEventListener("DOMContentLoaded", () => {
    const conteneur = document.querySelector("#cartesClasses");
    if (!conteneur) return;

    const creer = (balise, classe, texte) => {
        const element = document.createElement(balise);
        if (classe) element.className = classe;
        if (texte !== undefined) element.textContent = texte;
        return element;
    };

    const creerIcone = (nom) => {
        const icone = document.createElement("i");
        icone.className = `fa-solid ${nom || "fa-book-open"}`;
        icone.setAttribute("aria-hidden", "true");
        return icone;
    };

    const anneeDepuisSlug = (slug) => {
        const correspondance = String(slug || "").match(/(20\d{2})-(20\d{2})$/);
        return correspondance ? `${correspondance[1]}–${correspondance[2]}` : "Promotion en cours";
    };

    const ajouterFonction = (liste, icone, titre, description = "") => {
        const item = document.createElement("li");
        item.append(creerIcone(icone));
        const texte = document.createElement("span");
        const fort = creer("strong", "", titre);
        texte.append(fort);
        if (description) texte.append(document.createTextNode(` : ${description}`));
        item.append(texte);
        liste.append(item);
    };

    const creerCarteClasse = (config) => {
        const carte = creer("article", "carte-niveau");
        carte.dataset.niveau = config.court || config.slug;
        carte.dataset.type = "classe";
        carte.dataset.slug = config.slug;

        const badge = creer("span", "badge-dernier-choix");
        badge.hidden = true;
        badge.append(creerIcone("fa-clock-rotate-left"), document.createTextNode("Ton dernier choix"));
        carte.append(badge);

        const icone = creer("div", "icone-niveau");
        icone.append(creerIcone(config.icone));
        carte.append(icone);

        carte.append(creer("p", "etiquette-promotion", anneeDepuisSlug(config.slug)));
        carte.append(creer("h3", "", config.libelle || "Espace de classe"));

        const contenu = creer("div", "contenu-niveau");
        contenu.append(creer("p", "description-espace-classe",
            `Retrouve l'espace de ta promotion et les services mis à disposition de ses membres. L'accès est soumis aux modalités de validation de cette classe.`));

        const liste = creer("ul", "fonctions-classe");
        ajouterFonction(liste, "fa-folder-open", "Ressources pédagogiques", "supports organisés pour la classe");
        if (config.discussion) {
            ajouterFonction(liste, "fa-calendar-days", "Emploi du temps", "informations et changements de cours");
            ajouterFonction(liste, "fa-comments", "Discussion", "échanges entre camarades");
        } else if (config.gestionParResponsable) {
            ajouterFonction(liste, "fa-user-check", "Accès encadré", "demandes et membres gérés par le responsable");
        }
        contenu.append(liste);
        carte.append(contenu);

        const bouton = creer("button", "bouton-accent bouton-niveau", "Accéder à cet espace");
        bouton.type = "button";
        bouton.addEventListener("click", (evenement) => {
            if (window.GLClasses && typeof window.GLClasses.ouvrirClasse === "function") {
                window.GLClasses.ouvrirClasse(config.slug, evenement);
            } else {
                window.location.href = `acces-l2.html?classe=${encodeURIComponent(config.slug)}`;
            }
        });
        carte.append(bouton);
        return carte;
    };

    const creerCarteArchive = () => {
        const carte = creer("article", "carte-niveau carte-archive");
        carte.dataset.niveau = "archive-l1-2025-2026";
        carte.dataset.type = "archive";

        const badge = creer("span", "badge-archive", "Ancienne promotion");
        carte.append(badge);

        const icone = creer("div", "icone-niveau");
        icone.append(creerIcone("fa-box-archive"));
        carte.append(icone);

        carte.append(creer("p", "etiquette-promotion", "Année académique 2025–2026"));
        carte.append(creer("h3", "", "Archive pédagogique — L1"));

        const contenu = creer("div", "contenu-niveau");
        contenu.append(creer("p", "description-espace-classe",
            "Consulte les supports de l'ancienne promotion de L1. Les ressources et leurs conditions d'accès sont présentées dans l'espace dédié."));

        // Réutilise les liens de la liste canonique du panneau Matières,
        // afin d'éviter de maintenir deux listes de matières différentes.
        const matieres = Array.from(document.querySelectorAll("#listeMatieres a[href]"));
        if (matieres.length) {
            const liste = creer("ul", "liens-matieres-l1");
            liste.setAttribute("aria-label", "Matières de l'archive L1");
            matieres.forEach(source => {
                const item = document.createElement("li");
                const lien = creer("a", "", source.textContent.trim());
                lien.href = source.getAttribute("href");
                item.append(lien);
                liste.append(item);
            });
            contenu.append(liste);
        }
        carte.append(contenu);

        const bouton = creer("button", "bouton-accent bouton-niveau", "Consulter l'archive");
        bouton.type = "button";
        bouton.addEventListener("click", () => {
            const boutonMatieres = document.querySelector("#boutonMatieres");
            if (boutonMatieres) boutonMatieres.click();
        });
        carte.append(bouton);
        return carte;
    };

    const classes = window.GLClasse && Array.isArray(window.GLClasse.toutes)
        ? window.GLClasse.toutes
        : [];

    conteneur.replaceChildren();

    if (classes.length === 0) {
        conteneur.append(creer("p", "message-classes-indisponibles",
            "Les espaces de classe ne sont pas disponibles pour le moment. Réessaie ultérieurement."));
    } else {
        classes.forEach(config => conteneur.append(creerCarteClasse(config)));
    }

    // L'archive historique est distincte des classes actuellement configurées.
    conteneur.append(creerCarteArchive());

    const statClasses = document.querySelector("#statClasses");
    if (statClasses) statClasses.textContent = String(classes.length);

    const statArchives = document.querySelector("#statArchives");
    if (statArchives) statArchives.textContent = "1";
});

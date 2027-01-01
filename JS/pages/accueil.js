// ========================================================
// ACCUEIL GL HUB - Les classes, rangées par niveau
//
// Un bloc par niveau (Licence 1, Licence 2...), avec ses filières, puis un bloc pour les
// anciennes promotions. La liste vient de classes-nav.js (window.GLClasse.groupes) et le clic
// fait la même chose que dans le menu Classes (window.GLClasses.ouvrirEntree).
// La dernière classe ouverte est notée sur cet appareil : « Ton dernier choix ».
//
// Les éléments HTML sont créés avec createElement() et textContent.
// ========================================================
document.addEventListener("DOMContentLoaded", () => {

    const conteneur = document.querySelector("#cartesClasses");
    if (!conteneur || !window.GLClasse) return;

    const CLE_CHOIX = "niveauGL";

    const lireChoix = () => {
        try { return localStorage.getItem(CLE_CHOIX); }
        catch (_) { return null; }            // stockage bloqué : pas de « dernier choix »
    };
    const retenirChoix = (valeur) => {
        try { localStorage.setItem(CLE_CHOIX, valeur); }
        catch (_) { /* pas grave : le choix ne sera pas noté */ }
    };

    const creer = (balise, classe, ...contenu) => {
        const element = document.createElement(balise);
        if (classe) element.className = classe;
        element.append(...contenu);
        return element;
    };
    const annee = (config) => config.annee.replace("-", "–");

    // Une filière : un bouton qui ouvre la classe
    const creerFiliere = (config) => {
        const choix = config.cleMemoire || config.court;
        const gratuit = !config.espaceMigre;

        // Dans les anciennes promotions, le niveau et l'année ne sont pas dans le titre du bloc
        const nom = creer("strong", "", config.archive ? config.libelle : config.filiere);
        const texte = creer("span", "filiere-texte", nom);
        if (config.archive) texte.append(creer("span", "filiere-detail", gratuit ? `${annee(config)}, gratuit` : annee(config)));
        if (choix === lireChoix()) texte.append(creer("span", "filiere-detail", "Ton dernier choix"));

        const fleche = creer("i", "fa-solid fa-arrow-right");
        fleche.setAttribute("aria-hidden", "true");

        const bouton = creer("button", "bouton-filiere", texte, fleche);
        bouton.type = "button";
        bouton.dataset.slug = config.slug;
        bouton.addEventListener("click", (evenement) => {
            retenirChoix(choix);
            window.GLClasses.ouvrirEntree(config, evenement);
        });

        const ligne = creer("li", "", bouton);

        // L1 2025-2026 : ses cours sont dans les pages de matières, on y va directement
        if (gratuit) {
            const matieres = creer("ul", "liens-matieres-l1", ...window.GLClasses.matieresArchive().map((m) => {
                const lien = creer("a", "", m.nom);
                lien.href = m.page;
                return creer("li", "", lien);
            }));
            matieres.setAttribute("aria-label", `Matières de ${config.libelle} ${annee(config)}`);
            ligne.append(matieres);
        }
        return ligne;
    };

    const creerNiveau = (groupe) => creer("article", "carte-niveau",
        creer("h3", "", groupe.titre),
        creer("p", "etiquette-promotion", !groupe.archive ? annee(groupe)
            : groupe.classes.some((c) => c.espaceMigre) ? "Ouvertes à leurs étudiants" : "Ouvertes à tout compte connecté"),
        creer("ul", "filieres", ...groupe.classes.map(creerFiliere)));

    const afficherClasses = () => conteneur.replaceChildren(...window.GLClasse.groupes.map(creerNiveau));

    afficherClasses();
    document.addEventListener("gl:classes", afficherClasses);      // la base annonce d'autres classes
});

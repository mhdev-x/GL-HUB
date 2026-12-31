// ========================================================
// MATIÈRES - GL HUB : nom affiché
// Utilisé par l'accueil, l'emploi du temps et les espaces de classe.
// ========================================================
window.GLMatieres = (() => {

    const SIGLES = { uml: "UML", sql: "SQL", ia: "IA", c: "C", linux: "Linux" };

    return Object.freeze({

        // « MODÉLISATION UML » devient « Modélisation UML ». Un nom déjà en minuscules reste tel quel.
        nom: (nom) => {
            const texte = String(nom || "Matière");
            if (texte !== texte.toUpperCase()) return texte;
            const doux = texte.toLowerCase().replace(/\p{L}+/gu, (mot) => SIGLES[mot] || mot);
            return doux.charAt(0).toUpperCase() + doux.slice(1);
        }
    });
})();

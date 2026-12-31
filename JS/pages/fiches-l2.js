// Fiches de L2 : fiches-l2.html?matiere=algo montre une seule fiche, sinon la liste des fiches.
// Chargé juste après le contenu, pour choisir la fiche avant le premier affichage.
(() => {
    let matiere = new URLSearchParams(window.location.search).get("matiere");
    let fiche = [...document.querySelectorAll(".fiche")].find((f) => f.dataset.matiere === matiere);
    if (!fiche) return;

    fiche.hidden = false;
    document.querySelector("#listeFiches").hidden = true;
    document.title = `Comprendre ${fiche.querySelector("h1").textContent} - GL HUB`;
})();

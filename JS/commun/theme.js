document.addEventListener("DOMContentLoaded", () => {

    // ---------- Année du pied de page ----------
    let annee = document.querySelector("[data-annee]");
    if (annee) annee.textContent = new Date().getFullYear();

    // ---------- Gestion du Thème (Clair / Sombre) ----------
    let boutonTheme = document.querySelector("#themeToggle");

    let mettreAJourIcone = (theme) => {
        // Barre du navigateur : même couleur que le bandeau de la page (--gl-champ)
        let couleurNavigateur = document.querySelector('meta[name="theme-color"]');
        if (couleurNavigateur) couleurNavigateur.content = theme === "dark" ? "#121b3a" : "#1f43d6";

        if (boutonTheme) {
            let estSombre = theme === "dark";

            let icone = estSombre
                ? "fa-solid fa-moon"
                : "fa-solid fa-sun icone-soleil";

            boutonTheme.innerHTML = `<i class="${icone}" aria-hidden="true"></i>`;
            boutonTheme.setAttribute(
                "aria-label",
                estSombre ? "Activer le mode clair" : "Activer le mode sombre"
            );
            boutonTheme.setAttribute("aria-pressed", String(estSombre));
        }
    };

    // Récupère le thème sauvegardé ou applique "light" par défaut
    let themeSauvegarde = localStorage.getItem("theme") || "light";
    
    document.body.classList.toggle("dark-theme", themeSauvegarde === "dark");
    mettreAJourIcone(themeSauvegarde);

    if (boutonTheme) {
        boutonTheme.addEventListener("click", () => {
            let darkTheme = document.body.classList.toggle("dark-theme");
            let nouveauTheme = darkTheme ? "dark" : "light";
            
            localStorage.setItem("theme", nouveauTheme);
            mettreAJourIcone(nouveauTheme);
        });
    }

    // ---------- Effet transparent au scroll (nav) ----------
    let elementNav = document.querySelector("nav");
    if (elementNav) {
        window.addEventListener("scroll", () => {
            elementNav.classList.toggle("nav-scrolled", window.scrollY > 20);
        });
    }
});

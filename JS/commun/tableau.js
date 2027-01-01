// ========================================================
// TABLEAUX DE BORD - GL HUB : onglets, recherche dans une liste, initiales
// Utilisé par l'administration et la gestion de classe (styles : tableau.css).
//
//  - Onglets : <div role="tablist"> et ses boutons role="tab" aria-controls="id du panneau".
//    L'adresse garde l'onglet ouvert (admin-l2.html#membres).
//  - data-ouvre="id" sur un bouton : ouvre ce panneau (chiffres cliquables).
//  - data-filtre="id" sur un champ : filtre les lignes de cette liste.
// ========================================================
window.GLTableau = (() => {

    const simplifier = (texte) => texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    // Rond avec les initiales : « Awa Ndiaye » donne AN
    const avatar = (nom) => {
        const rond = document.createElement("span");
        rond.className = "avatar-gl";
        rond.setAttribute("aria-hidden", "true");
        const mots = String(nom || "").trim().split(/\s+/).filter(Boolean);
        const initiales = mots.length > 1 ? mots[0][0] + mots[mots.length - 1][0] : (mots[0] || "?").slice(0, 2);
        rond.textContent = initiales.toUpperCase();
        return rond;
    };

    // Classe de la base ({ slug, nom }) : niveau « l3-gl », annee, filiere, court « L3 » et page d'administration
    const lireClasse = ({ slug, nom }) => {
        const [niveau, sigle] = slug.split("-");
        const gl = sigle === "gl";
        return {
            slug: slug,
            niveau: `${niveau}-${sigle}`,
            niveauLong: `${niveau[0] === "l" ? "Licence" : "Master"} ${niveau[1]}`,
            annee: slug.slice(-9),
            filiere: nom.replace(/^(Licence|Master) \d /, ""),
            sigle: sigle,
            libelle: `${niveau.toUpperCase()} ${nom.replace(/^(Licence|Master) \d /, "")}`,
            court: niveau.toUpperCase() + (gl ? "" : ` ${sigle.toUpperCase()}`),
            page: gl && /^l[12]$/.test(niveau) ? `admin-${niveau}.html?classe=${slug}` : `admin-${slug}.html`
        };
    };

    // Petit nombre affiché dans un onglet ; rien s'il n'y a rien à signaler
    const compter = (idPanneau, nombre) => {
        const bulle = document.querySelector(`[role="tab"][aria-controls="${idPanneau}"] .onglet-nombre`);
        if (!bulle) return;
        bulle.textContent = nombre;
        bulle.hidden = !nombre;
    };

    const brancherOnglets = (barre) => {
        const onglets = [...barre.querySelectorAll('[role="tab"]')];
        const panneauDe = (onglet) => document.getElementById(onglet.getAttribute("aria-controls"));

        const ouvrir = (choisi, memoriser) => {
            onglets.forEach((onglet) => {
                const actif = onglet === choisi;
                onglet.setAttribute("aria-selected", String(actif));
                onglet.tabIndex = actif ? 0 : -1;
                panneauDe(onglet).hidden = !actif;
            });
            // Sur téléphone, la barre défile : l'onglet ouvert reste visible
            barre.scrollLeft = choisi.offsetLeft - (barre.clientWidth - choisi.offsetWidth) / 2;
            if (memoriser) history.replaceState(history.state, "", `#${choisi.getAttribute("aria-controls")}`);
        };
        const trouver = (id) => onglets.find((onglet) => onglet.getAttribute("aria-controls") === id);

        onglets.forEach((onglet, i) => {
            onglet.addEventListener("click", () => ouvrir(onglet, true));
            onglet.addEventListener("keydown", (e) => {
                const cible = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: onglets.length - 1 }[e.key];
                if (cible === undefined) return;
                e.preventDefault();
                const suivant = onglets[(cible + onglets.length) % onglets.length];
                ouvrir(suivant, true);
                suivant.focus();
            });
        });

        document.querySelectorAll("[data-ouvre]").forEach((bouton) => {
            bouton.addEventListener("click", () => {
                const onglet = trouver(bouton.dataset.ouvre);
                if (!onglet) return;
                ouvrir(onglet, true);
                onglet.focus({ preventScroll: true });
                barre.scrollIntoView({ block: "nearest" });
            });
        });

        window.addEventListener("hashchange", () => {
            const onglet = trouver(location.hash.slice(1));
            if (onglet) ouvrir(onglet, false);
        });
        ouvrir(trouver(location.hash.slice(1)) || onglets[0], false);
    };

    const brancherFiltre = (champ) => {
        const liste = document.getElementById(champ.dataset.filtre);
        const vide = document.createElement("p");
        vide.className = "message-chargement";
        vide.textContent = "Aucun résultat pour cette recherche.";
        vide.hidden = true;
        liste.after(vide);

        const filtrer = () => {
            const cherche = simplifier(champ.value.trim());
            let visibles = 0;
            [...liste.children].forEach((ligne) => {
                ligne.hidden = !!cherche && !simplifier(ligne.textContent).includes(cherche);
                if (!ligne.hidden) visibles++;
            });
            vide.hidden = !cherche || visibles > 0;
        };
        champ.addEventListener("input", filtrer);
        new MutationObserver(filtrer).observe(liste, { childList: true });   // liste rechargée
    };

    document.addEventListener("DOMContentLoaded", () => {
        document.querySelectorAll('[role="tablist"]').forEach(brancherOnglets);
        document.querySelectorAll("[data-filtre]").forEach(brancherFiltre);
    });

    return Object.freeze({ avatar, compter, lireClasse });
})();

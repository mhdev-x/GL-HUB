// ========================================================
// INFOS DE LA CLASSE : ce qui arrive, et l'historique daté
//
// Adresse : infos-l1-gl-2026-2027.html       à venir (une adresse par classe, voir classes-nav.js)
//           ...#historique                    tout ce qui est passé ou annulé
//           ...#devoirs                       à venir, un seul type (ou #td, #examens)
//           infos.html?classe=...&annonce=id  ouvre cette annonce (lien des notifications)
// ========================================================
document.addEventListener("DOMContentLoaded", () => {

    const A = window.GLAnnonces;
    const { el } = A;
    const zone = document.querySelector("#zoneInfos");
    const titre = document.querySelector("#titreInfos");
    const surtitre = document.querySelector("#surtitreInfos");
    const examen = document.querySelector("#prochainExamen");
    const lienAnnoncer = document.querySelector("#lienAnnoncer");
    const outils = document.querySelector("#outilsInfos");
    const champ = document.querySelector("#rechercheInfos");
    const parametres = new URLSearchParams(location.search);
    const config = window.GLClasse.config;

    // Ce que dit l'adresse : la vue et le type d'annonces
    const TYPES_ADRESSE = { "#devoirs": "devoir", "#td": "td", "#examens": "examen" };
    const lireAdresse = () => ({ vue: location.hash === "#historique" ? "passe" : "avenir", type: TYPES_ADRESSE[location.hash] || "tout" });
    const ecrireAdresse = () => {
        const suite = etat.vue === "passe" ? "#historique" : Object.keys(TYPES_ADRESSE).find((c) => TYPES_ADRESSE[c] === etat.type) || "";
        history.replaceState(history.state, "", location.pathname + location.search + suite);
        if (window.GLNav) window.GLNav.marquerRaccourci();
    };

    const etat = { ...lireAdresse(), cherche: "", donnees: null, options: null };
    let aOuvrir = parametres.get("annonce");

    const carte = (titreCarte, texte, action) => el("section", "carte-acces-l2", el("h2", "", titreCarte), el("p", "", texte), ...(action ? [action] : []));

    // ---------- Affichage ----------
    const groupeDe = (a) => {
        const date = A.quand(a);
        if (etat.vue === "passe") return date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
        const n = A.ecart(date);
        return n <= 2 ? "Dans les deux jours" : n <= 7 ? "Dans la semaine" : "Plus tard";
    };

    const afficher = () => {
        const passe = etat.vue === "passe";
        const { liste } = etat.donnees;
        document.querySelectorAll("[data-vue]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.vue === etat.vue)));
        document.querySelectorAll("[data-type]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.type === etat.type)));
        titre.textContent = passe ? "Historique de la classe" : "Ce qui t'attend";

        const prochain = A.aVenir(liste).find((a) => a.type === "examen");
        examen.hidden = !prochain;
        if (prochain) {
            examen.replaceChildren("Prochain examen", el("b", "", A.dans(A.quand(prochain))),
                A.nomMatiere(prochain, etat.options) || prochain.titre);
        }

        const cherche = A.simplifier(etat.cherche.trim());
        const visibles = (passe ? A.passees(liste) : A.aVenir(liste)).filter((a) =>
            (etat.type === "tout" || a.type === etat.type) &&
            (!cherche || A.simplifier(`${a.titre} ${a.details || ""} ${A.nomMatiere(a, etat.options)}`).includes(cherche)));

        const groupes = new Map();
        visibles.forEach((a) => {
            const nom = groupeDe(a);
            groupes.set(nom, [...(groupes.get(nom) || []), a]);
        });

        const RIEN = { devoir: "Aucun devoir", td: "Aucun TD à rendre", examen: "Aucun examen", info: "Aucune information" };
        const contenu = [...groupes].map(([nom, annonces]) =>
            el("section", "groupe-infos", el("h2", "", nom), A.creerListe(annonces, etat.options)));
        if (!contenu.length) {
            contenu.push(el("p", "message-chargement", cherche ? "Rien ne correspond à ta recherche."
                : RIEN[etat.type] ? `${RIEN[etat.type]} ${passe ? "dans l'historique" : "à venir pour l'instant"}.`
                : passe ? "L'historique est vide pour l'instant. Chaque annonce y restera, avec sa date."
                : "Rien de prévu pour l'instant. Les devoirs, les TD à rendre, les examens et les informations de ta classe s'afficheront ici."));
        } else if (passe) {
            contenu.unshift(el("p", "message-chargement", "Tout ce qui a été annoncé à ta classe reste ici, avec sa date."));
        }
        zone.replaceChildren(...contenu);
    };

    // ---------- Chargement ----------
    const connexion = () => {
        const b = A.bouton("bouton-accent", "Se connecter");
        b.addEventListener("click", () => window.ouvrirModaleAuth && window.ouvrirModaleAuth());
        return b;
    };

    const charger = async (session, estActuel) => {
        outils.hidden = true;
        lienAnnoncer.hidden = true;
        examen.hidden = true;
        surtitre.textContent = `${config.libelle}, ${config.annee.replace("-", "–")}`;
        if (!session) {
            zone.replaceChildren(carte("Connecte-toi pour continuer", "Les devoirs, les TD à rendre, les examens et les informations sont réservés aux étudiants de la classe.", connexion()));
            return;
        }
        zone.replaceChildren(el("p", "message-chargement", "Chargement des informations…"));
        try {
            const classe = await window.GLClasse.trouver(session.user.id, window.GLClasse.slug);
            if (!estActuel()) return;
            if (!classe) {
                const lien = el("a", "bouton-accent", "Demander l'accès");
                lien.href = window.GLClasse.url("acces-l2.html");
                zone.replaceChildren(carte("Accès réservé à la classe", `Tu n'as pas encore accès à la ${config.libelle}.`, lien));
                return;
            }
            const [donnees, matieres] = await Promise.all([
                A.charger(classe.id, session.user.id),
                supabaseClient.from("matieres_classe").select("id, nom, slug").eq("classe_id", classe.id)
            ]);
            if (matieres.error) throw matieres.error;
            if (!estActuel()) return;
            if (!donnees.disponible) {
                zone.replaceChildren(carte("Bientôt disponible", "Les devoirs, les TD à rendre, les examens et les informations de ta classe arrivent ici très prochainement."));
                return;
            }
            etat.donnees = donnees;
            etat.options = {
                faites: donnees.faites,
                matieres: new Map(matieres.data.map((m) => [m.id, m])),
                idUtilisateur: session.user.id,
                adresse: (m) => {
                    const base = window.GLClasse.url("espace-l2.html", classe.slug);
                    return `${base}${base.includes("?") ? "&" : "?"}matiere=${encodeURIComponent(m.slug)}`;
                },
                apres: afficher,
                supprimee: classe.estAdmin && ((a) => {
                    etat.donnees.liste = etat.donnees.liste.filter((x) => x.id !== a.id);
                    afficher();
                })
            };
            outils.hidden = false;
            lienAnnoncer.hidden = !classe.peutGerer;
            const demandee = donnees.liste.find((a) => a.id === aOuvrir);
            if (demandee && A.estPassee(demandee)) etat.vue = "passe";
            afficher();
            if (demandee) A.ouvrirFiche(demandee, etat.options);
            else if (aOuvrir) A.prevenir("Cette annonce n'existe plus.");
            aOuvrir = null;
        } catch (e) {
            console.error("Infos :", e);
            if (!estActuel()) return;
            const b = A.bouton("bouton-accent", "Réessayer");
            b.addEventListener("click", () => charger(session, estActuel));
            zone.replaceChildren(carte("Un problème est survenu", "Impossible de charger les informations. Vérifie ta connexion, puis réessaie.", b));
        }
    };

    // ---------- Boutons ----------
    document.querySelectorAll("[data-vue]").forEach((b) => b.addEventListener("click", () => {
        etat.vue = b.dataset.vue;
        ecrireAdresse();
        afficher();
    }));
    document.querySelectorAll("[data-type]").forEach((b) => b.addEventListener("click", () => {
        etat.type = b.dataset.type;
        ecrireAdresse();
        afficher();
    }));
    champ.addEventListener("input", () => { etat.cherche = champ.value; afficher(); });
    window.addEventListener("hashchange", () => {
        Object.assign(etat, lireAdresse());
        if (etat.donnees) afficher();
    });

    // Le client Supabase ne doit pas être rappelé depuis l'intérieur de cet écouteur : d'où le setTimeout.
    let utilisateur;
    supabaseClient.auth.onAuthStateChange((_evenement, session) => {
        const id = session ? session.user.id : null;
        if (id === utilisateur) return;
        utilisateur = id;
        setTimeout(() => charger(session, () => utilisateur === id), 0);
    });
});

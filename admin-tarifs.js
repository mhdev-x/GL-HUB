// ========================================================
// ADMIN : TARIFS DE L'ARCHIVE L1 2025-2026, PAR MATIERE
//
// Réservé à l'administrateur. Chaque matière a son prix (colonne matieres.prix,
// en FCFA, 0 = matière libre). L'étudiant achète la matière complète ; le
// premier cours de chaque matière est gratuit (règle décidée côté serveur par
// la fonction SQL a_acces, voir la migration 20261129_prix_par_matiere.sql).
// La modification d'une matière est réservée à l'admin par une règle RLS :
// même en appelant Supabase directement, un autre compte serait refusé.
// Le prix est relu côté serveur au moment du paiement : changer un montant
// n'affecte jamais un paiement déjà fait.
// Tous les textes affichés passent par textContent (jamais innerHTML).
// ========================================================
document.addEventListener("DOMContentLoaded", () => {

    let PRIX_MAX = 100000;

    let vues = {
        chargement: document.querySelector("#vueChargement"),
        connexion: document.querySelector("#vueConnexion"),
        interdit: document.querySelector("#vueInterdit"),
        erreur: document.querySelector("#vueErreur"),
        tarifs: document.querySelector("#vueTarifs")
    };

    let messageErreurTarifs = document.querySelector("#messageErreurTarifs");
    let messageTarifs = document.querySelector("#messageTarifs");
    let statMatieres = document.querySelector("#statMatieres");
    let statAcheteurs = document.querySelector("#statAcheteurs");
    let statEncaisse = document.querySelector("#statEncaisse");
    let formGlobal = document.querySelector("#formGlobal");
    let prixGlobal = document.querySelector("#prixGlobal");
    let boutonGlobal = document.querySelector("#boutonGlobal");
    let listeTarifsMatieres = document.querySelector("#listeTarifsMatieres");

    let etat = { matieres: [], ressources: [], paiements: [] };
    let minuteurMessage = null;

    // ---------- Utilitaires ----------
    let montrerVue = (nom) => {
        Object.keys(vues).forEach(cle => { vues[cle].hidden = cle !== nom; });
    };

    let montrerErreur = (message) => {
        messageErreurTarifs.textContent = message;
        montrerVue("erreur");
    };

    let afficherMessage = (texte, type) => {
        messageTarifs.textContent = texte;
        messageTarifs.className = `gc-message ${type}`;
        messageTarifs.hidden = false;
        clearTimeout(minuteurMessage);
        minuteurMessage = setTimeout(() => { messageTarifs.hidden = true; }, 6000);
    };

    let icone = (classes) => {
        let i = document.createElement("i");
        i.className = classes;
        return i;
    };

    let nomMatiere = (matiere) => matiere.nom || matiere.slug || "Matière";

    // Prix valide : entier entre 0 et PRIX_MAX, sinon null
    let lirePrix = (texte) => {
        if (String(texte).trim() === "") return null;
        let nombre = Number(texte);
        if (!Number.isInteger(nombre) || nombre < 0 || nombre > PRIX_MAX) return null;
        return nombre;
    };

    let formaterPrix = (prix) => `${prix} FCFA`;

    // Le premier cours d'une matière : le cours de plus petit "ordre" (même règle que la base)
    let premierCours = (idMatiere) => {
        let cours = etat.ressources.filter(r =>
            r.matiere_id === idMatiere
            && String(r.type || "").trim().toLowerCase() === "cours"
            && r.ordre !== null
        );
        if (cours.length === 0) return null;
        return cours.reduce((premier, r) => (r.ordre < premier.ordre ? r : premier));
    };

    // ---------- Une ligne : une matière ----------
    let creerLigne = (matiere) => {
        let ressourcesMatiere = etat.ressources.filter(r => r.matiere_id === matiere.id);
        let paiementsMatiere = etat.paiements.filter(p => p.matiere_id === matiere.id);
        let encaisse = paiementsMatiere.reduce((total, p) => total + (p.montant || 0), 0);
        let gratuit = premierCours(matiere.id);

        let carte = document.createElement("div");
        carte.className = "gc-carte";

        let infos = document.createElement("div");
        infos.className = "gc-infos";
        let titre = document.createElement("h4");
        titre.textContent = nomMatiere(matiere);
        let ligneContenu = document.createElement("p");
        ligneContenu.textContent = `${ressourcesMatiere.length} ressource${ressourcesMatiere.length > 1 ? "s" : ""} | ${gratuit ? `premier cours gratuit : ${gratuit.titre}` : "aucun cours identifié comme premier cours"}`;
        let ligneVentes = document.createElement("p");
        ligneVentes.textContent = `${paiementsMatiere.length} paiement${paiementsMatiere.length > 1 ? "s" : ""} validé${paiementsMatiere.length > 1 ? "s" : ""} | ${formaterPrix(encaisse)} encaissés${matiere.prix === 0 ? " | matière libre" : ""}`;
        infos.append(titre, ligneContenu, ligneVentes);

        let zonePrix = document.createElement("div");
        zonePrix.className = "gc-prix";

        let champ = document.createElement("input");
        champ.type = "number";
        champ.min = "0";
        champ.max = String(PRIX_MAX);
        champ.step = "50";
        champ.value = String(matiere.prix);
        champ.setAttribute("aria-label", `Prix de la matière ${nomMatiere(matiere)} en FCFA`);

        let boutonEnregistrer = document.createElement("button");
        boutonEnregistrer.type = "button";
        boutonEnregistrer.className = "gc-bouton gc-petit";
        boutonEnregistrer.append(icone("fa-solid fa-floppy-disk"), "Enregistrer");
        boutonEnregistrer.disabled = true;

        champ.addEventListener("input", () => {
            let prix = lirePrix(champ.value);
            boutonEnregistrer.disabled = prix === null || prix === matiere.prix;
        });

        boutonEnregistrer.addEventListener("click", async () => {
            let prix = lirePrix(champ.value);
            if (prix === null) {
                afficherMessage(`Entre un prix entier entre 0 et ${PRIX_MAX} FCFA.`, "erreur");
                return;
            }
            boutonEnregistrer.disabled = true;
            try {
                // .select() permet de vérifier qu'une ligne a bien été modifiée (la RLS ne renvoie pas d'erreur sinon)
                let { data, error } = await supabaseClient
                    .from("matieres")
                    .update({ prix: prix })
                    .eq("id", matiere.id)
                    .select("id");
                if (error) throw error;
                if (!data || data.length === 0) {
                    afficherMessage("Modification refusée : vérifie que ton compte est bien administrateur.", "erreur");
                    boutonEnregistrer.disabled = false;
                    return;
                }
                afficherMessage(`« ${nomMatiere(matiere)} » : ${formaterPrix(prix)}.`, "succes");
                await chargerTout();
            } catch (e) {
                console.error("Erreur Supabase (prix) :", e);
                afficherMessage(`Enregistrement impossible : ${e.message || "réessaie dans un instant"}`, "erreur");
                boutonEnregistrer.disabled = false;
            }
        });

        zonePrix.append(champ, document.createTextNode("FCFA"), boutonEnregistrer);
        carte.append(infos, zonePrix);
        return carte;
    };

    // ---------- Affichage ----------
    let afficher = () => {
        statMatieres.textContent = etat.matieres.length;
        statAcheteurs.textContent = etat.paiements.length;
        statEncaisse.textContent = etat.paiements.reduce((total, p) => total + (p.montant || 0), 0);

        if (etat.matieres.length === 0) {
            let vide = document.createElement("p");
            vide.className = "gc-vide";
            vide.textContent = "Aucune matière dans l'archive.";
            listeTarifsMatieres.replaceChildren(vide);
        } else {
            listeTarifsMatieres.replaceChildren(...etat.matieres.map(creerLigne));
        }
    };

    // ---------- Chargement ----------
    let chargerTout = async () => {
        let [reponseMatieres, reponseRessources, reponsePaiements] = await Promise.all([
            supabaseClient.from("matieres").select("*"),
            supabaseClient.from("ressources").select("id, matiere_id, titre, type, ordre"),
            supabaseClient.from("paiements").select("matiere_id, montant").eq("statut", "valide").not("matiere_id", "is", null)
        ]);
        if (reponseMatieres.error) throw reponseMatieres.error;
        if (reponseRessources.error) throw reponseRessources.error;
        if (reponsePaiements.error) throw reponsePaiements.error;

        etat.matieres = (reponseMatieres.data || []).sort((a, b) => nomMatiere(a).localeCompare(nomMatiere(b), "fr"));
        etat.ressources = reponseRessources.data || [];
        etat.paiements = reponsePaiements.data || [];
        afficher();
    };

    // ---------- Un prix pour toutes les matières ----------
    formGlobal.addEventListener("submit", async (e) => {
        e.preventDefault();
        let prix = lirePrix(prixGlobal.value);
        if (prix === null) {
            afficherMessage(`Entre un prix entier entre 0 et ${PRIX_MAX} FCFA.`, "erreur");
            return;
        }
        if (etat.matieres.length === 0) return;

        if (!confirm(`Mettre le prix de ${etat.matieres.length} matière${etat.matieres.length > 1 ? "s" : ""} à ${formaterPrix(prix)} ?`)) return;

        boutonGlobal.disabled = true;
        try {
            let { data, error } = await supabaseClient
                .from("matieres")
                .update({ prix: prix })
                .in("id", etat.matieres.map(m => m.id))
                .select("id");
            if (error) throw error;
            let nombre = data ? data.length : 0;
            if (nombre === 0) {
                afficherMessage("Modification refusée : vérifie que ton compte est bien administrateur.", "erreur");
            } else {
                afficherMessage(`${nombre} matière${nombre > 1 ? "s" : ""} à ${formaterPrix(prix)}.`, "succes");
                prixGlobal.value = "";
                await chargerTout();
            }
        } catch (erreur) {
            console.error("Erreur Supabase (prix global) :", erreur);
            afficherMessage(`Action impossible : ${erreur.message || "réessaie dans un instant"}`, "erreur");
        } finally {
            boutonGlobal.disabled = false;
        }
    });

    // ---------- Décider quelle vue afficher ----------
    let initialiser = async () => {
        montrerVue("chargement");
        try {
            let { data: sessionData } = await supabaseClient.auth.getSession();
            if (!sessionData.session) {
                montrerVue("connexion");
                return;
            }

            let { data: admin, error: erreurAdmin } = await supabaseClient
                .from("admins")
                .select("user_id")
                .eq("user_id", sessionData.session.user.id)
                .maybeSingle();
            if (erreurAdmin) throw erreurAdmin;
            if (!admin) {
                montrerVue("interdit");
                return;
            }

            await chargerTout();
            montrerVue("tarifs");
        } catch (e) {
            console.error(e);
            montrerErreur("Impossible de charger la page. Vérifie ta connexion, puis réessaie. Si le problème continue, vérifie que la migration des prix par matière a bien été exécutée.");
        }
    };

    // ---------- Boutons ----------
    document.querySelector("#boutonConnexionTarifs").addEventListener("click", () => {
        if (window.ouvrirModaleAuth) window.ouvrirModaleAuth();
    });
    document.querySelector("#boutonReessayer").addEventListener("click", initialiser);

    // ---------- Réagir à la connexion / déconnexion ----------
    let dernierIdUtilisateur;
    supabaseClient.auth.onAuthStateChange((_evenement, session) => {
        let idActuel = session ? session.user.id : null;
        if (idActuel === dernierIdUtilisateur) return;
        dernierIdUtilisateur = idActuel;
        setTimeout(initialiser, 0); // évite d'appeler Supabase pendant le callback d'authentification
    });
});
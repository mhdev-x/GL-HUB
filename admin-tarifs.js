// ========================================================
// ADMIN : TARIFS DE L'ARCHIVE L1 2025-2026
//
// Réservé à l'administrateur. Le prix de chaque ressource est dans la
// colonne ressources.prix (en FCFA, 0 = ressource libre) :
//  - modification d'une ressource : règle RLS "ressources_admin_update"
//  - prix en une fois : fonction SQL definir_prix_ressources (admin seulement)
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
    let statRessources = document.querySelector("#statRessources");
    let statPayantes = document.querySelector("#statPayantes");
    let statLibres = document.querySelector("#statLibres");
    let formGlobal = document.querySelector("#formGlobal");
    let matiereCible = document.querySelector("#matiereCible");
    let prixGlobal = document.querySelector("#prixGlobal");
    let boutonGlobal = document.querySelector("#boutonGlobal");
    let listeTarifs = document.querySelector("#listeTarifs");

    let etat = { matieres: [], ressources: [] };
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

    // ---------- Une ligne : une ressource ----------
    let creerLigne = (ressource) => {
        let carte = document.createElement("div");
        carte.className = "gc-carte";

        let infos = document.createElement("div");
        infos.className = "gc-infos";
        let titre = document.createElement("h4");
        titre.textContent = ressource.titre;
        let detail = document.createElement("p");
        detail.textContent = `${ressource.type || "ressource"} | prix actuel : ${formaterPrix(ressource.prix)}${ressource.prix === 0 ? " (libre)" : ""}`;
        infos.append(titre, detail);

        let zonePrix = document.createElement("div");
        zonePrix.className = "gc-prix";

        let champ = document.createElement("input");
        champ.type = "number";
        champ.min = "0";
        champ.max = String(PRIX_MAX);
        champ.step = "50";
        champ.value = String(ressource.prix);
        champ.setAttribute("aria-label", `Prix de ${ressource.titre} en FCFA`);

        let boutonEnregistrer = document.createElement("button");
        boutonEnregistrer.type = "button";
        boutonEnregistrer.className = "gc-bouton gc-petit";
        boutonEnregistrer.append(icone("fa-solid fa-floppy-disk"), "Enregistrer");
        boutonEnregistrer.disabled = true;

        champ.addEventListener("input", () => {
            let prix = lirePrix(champ.value);
            boutonEnregistrer.disabled = prix === null || prix === ressource.prix;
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
                    .from("ressources")
                    .update({ prix: prix })
                    .eq("id", ressource.id)
                    .select("id");
                if (error) throw error;
                if (!data || data.length === 0) {
                    afficherMessage("Modification refusée : vérifie que ton compte est bien administrateur.", "erreur");
                    boutonEnregistrer.disabled = false;
                    return;
                }
                afficherMessage(`« ${ressource.titre} » : ${formaterPrix(prix)}.`, "succes");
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
        let total = etat.ressources.length;
        let libres = etat.ressources.filter(r => r.prix === 0).length;
        statRessources.textContent = total;
        statLibres.textContent = libres;
        statPayantes.textContent = total - libres;

        // Menu de la matière concernée par "Appliquer en une fois"
        let selection = matiereCible.value;
        let options = [new Option("Toutes les matières", "")];
        etat.matieres.forEach(m => options.push(new Option(nomMatiere(m), m.id)));
        matiereCible.replaceChildren(...options);
        matiereCible.value = etat.matieres.some(m => m.id === selection) ? selection : "";

        // Une section par matière
        let groupes = [];
        etat.matieres.forEach(matiere => {
            let ressources = etat.ressources.filter(r => r.matiere_id === matiere.id);
            if (ressources.length === 0) return;

            let titre = document.createElement("h4");
            titre.className = "gc-titre";
            titre.append(icone("fa-solid fa-book"), `${nomMatiere(matiere)} (${ressources.length})`);

            let liste = document.createElement("div");
            liste.className = "gc-liste";
            liste.replaceChildren(...ressources.map(creerLigne));
            groupes.push(titre, liste);
        });

        if (groupes.length === 0) {
            let vide = document.createElement("p");
            vide.className = "gc-vide";
            vide.textContent = "Aucune ressource dans l'archive.";
            groupes.push(vide);
        }
        listeTarifs.replaceChildren(...groupes);
    };

    // ---------- Chargement ----------
    let chargerTout = async () => {
        let [reponseMatieres, reponseRessources] = await Promise.all([
            supabaseClient.from("matieres").select("*"),
            supabaseClient
                .from("ressources")
                .select("id, matiere_id, titre, type, prix, ordre")
                .order("ordre", { ascending: true })
        ]);
        if (reponseMatieres.error) throw reponseMatieres.error;
        if (reponseRessources.error) throw reponseRessources.error;

        etat.matieres = (reponseMatieres.data || []).sort((a, b) => nomMatiere(a).localeCompare(nomMatiere(b), "fr"));
        etat.ressources = reponseRessources.data || [];
        afficher();
    };

    // ---------- Prix en une fois ----------
    formGlobal.addEventListener("submit", async (e) => {
        e.preventDefault();
        let prix = lirePrix(prixGlobal.value);
        if (prix === null) {
            afficherMessage(`Entre un prix entier entre 0 et ${PRIX_MAX} FCFA.`, "erreur");
            return;
        }

        let idMatiere = matiereCible.value || null;
        let concernees = idMatiere
            ? etat.ressources.filter(r => r.matiere_id === idMatiere).length
            : etat.ressources.length;
        let portee = idMatiere
            ? `la matière « ${nomMatiere(etat.matieres.find(m => m.id === idMatiere) || {})} »`
            : "TOUTES les matières";

        if (!confirm(`Mettre le prix de ${concernees} ressource${concernees > 1 ? "s" : ""} à ${formaterPrix(prix)} pour ${portee} ?`)) return;

        boutonGlobal.disabled = true;
        try {
            let { data, error } = await supabaseClient.rpc("definir_prix_ressources", {
                p_prix: prix,
                p_matiere: idMatiere
            });
            if (error) throw error;
            afficherMessage(`${data} ressource${data > 1 ? "s" : ""} à ${formaterPrix(prix)}.`, "succes");
            prixGlobal.value = "";
            await chargerTout();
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
            montrerErreur("Impossible de charger la page. Vérifie ta connexion, puis réessaie.");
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

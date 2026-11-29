// ========================================================
// ADMIN : TARIFS DE L'ARCHIVE L1 2025-2026, PAR MODULE
//
// Réservé à l'administrateur. Un module regroupe des matières ; l'étudiant
// paie le module une fois et débloque toutes ses matières.
//  - créer, renommer, changer le prix, supprimer un module (table modules)
//  - rattacher chaque matière à un module (colonne matieres.module_id)
// Toutes ces écritures sont réservées à l'admin par les règles RLS : même en
// appelant Supabase directement, un autre compte serait refusé.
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
    let statModules = document.querySelector("#statModules");
    let statAcheteurs = document.querySelector("#statAcheteurs");
    let statEncaisse = document.querySelector("#statEncaisse");
    let listeModules = document.querySelector("#listeModules");
    let formModule = document.querySelector("#formModule");
    let nomNouveauModule = document.querySelector("#nomNouveauModule");
    let prixNouveauModule = document.querySelector("#prixNouveauModule");
    let boutonCreerModule = document.querySelector("#boutonCreerModule");
    let alerteSansModule = document.querySelector("#alerteSansModule");
    let listeMatieresArchive = document.querySelector("#listeMatieresArchive");

    let etat = { modules: [], matieres: [], ressources: [], paiements: [] };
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

    let creerBouton = (classe, classeIcone, texte, auClic) => {
        let bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = classe;
        bouton.append(icone(classeIcone), texte);
        bouton.addEventListener("click", auClic);
        return bouton;
    };

    // ---------- Un module : nom, prix, statistiques ----------
    let creerCarteModule = (module) => {
        let matieresDuModule = etat.matieres.filter(m => m.module_id === module.id);
        let paiementsDuModule = etat.paiements.filter(p => p.module_id === module.id);
        let encaisse = paiementsDuModule.reduce((total, p) => total + (p.montant || 0), 0);

        let carte = document.createElement("div");
        carte.className = "gc-carte";

        let champs = document.createElement("div");
        champs.className = "gc-champs";

        let champNom = document.createElement("input");
        champNom.type = "text";
        champNom.maxLength = 80;
        champNom.value = module.nom;
        champNom.setAttribute("aria-label", "Nom du module");

        let zonePrix = document.createElement("div");
        zonePrix.className = "gc-prix";
        let champPrix = document.createElement("input");
        champPrix.type = "number";
        champPrix.min = "0";
        champPrix.max = String(PRIX_MAX);
        champPrix.step = "50";
        champPrix.value = String(module.prix);
        champPrix.setAttribute("aria-label", `Prix du module ${module.nom} en FCFA`);

        let boutonEnregistrer = creerBouton("gc-bouton gc-petit", "fa-solid fa-floppy-disk", "Enregistrer", async () => {
            let nom = champNom.value.trim();
            let prix = lirePrix(champPrix.value);
            if (!nom) {
                afficherMessage("Donne un nom au module.", "erreur");
                return;
            }
            if (prix === null) {
                afficherMessage(`Entre un prix entier entre 0 et ${PRIX_MAX} FCFA.`, "erreur");
                return;
            }
            boutonEnregistrer.disabled = true;
            try {
                // .select() permet de vérifier qu'une ligne a bien été modifiée (la RLS ne renvoie pas d'erreur sinon)
                let { data, error } = await supabaseClient
                    .from("modules")
                    .update({ nom: nom, prix: prix })
                    .eq("id", module.id)
                    .select("id");
                if (error) throw error;
                if (!data || data.length === 0) {
                    afficherMessage("Modification refusée : vérifie que ton compte est bien administrateur.", "erreur");
                    boutonEnregistrer.disabled = false;
                    return;
                }
                afficherMessage(`« ${nom} » : ${formaterPrix(prix)}.`, "succes");
                await chargerTout();
            } catch (e) {
                console.error("Erreur Supabase (module) :", e);
                afficherMessage(`Enregistrement impossible : ${e.message || "réessaie dans un instant"}`, "erreur");
                boutonEnregistrer.disabled = false;
            }
        });
        boutonEnregistrer.disabled = true;

        // Le bouton ne s'active que si quelque chose a changé et reste valide
        let surChangement = () => {
            let prix = lirePrix(champPrix.value);
            let nom = champNom.value.trim();
            boutonEnregistrer.disabled = !nom || prix === null || (nom === module.nom && prix === module.prix);
        };
        champNom.addEventListener("input", surChangement);
        champPrix.addEventListener("input", surChangement);

        zonePrix.append(champPrix, document.createTextNode("FCFA"), boutonEnregistrer);
        champs.append(champNom, zonePrix);

        let infos = document.createElement("div");
        infos.className = "gc-infos";
        let ligneMatieres = document.createElement("p");
        ligneMatieres.textContent = matieresDuModule.length > 0
            ? `Matières : ${matieresDuModule.map(nomMatiere).join(", ")}`
            : "Aucune matière rattachée pour le moment.";
        let ligneVentes = document.createElement("p");
        ligneVentes.textContent = `${paiementsDuModule.length} paiement${paiementsDuModule.length > 1 ? "s" : ""} validé${paiementsDuModule.length > 1 ? "s" : ""} | ${formaterPrix(encaisse)} encaissés${module.prix === 0 ? " | module libre" : ""}`;
        infos.append(ligneMatieres, ligneVentes);

        let boutonSupprimer = creerBouton("gc-bouton gc-bouton-danger gc-petit", "fa-solid fa-trash", "Supprimer", async () => {
            let avertissement = matieresDuModule.length > 0
                ? `\n${matieresDuModule.length} matière(s) n'auront plus de module et seront verrouillées (sauf pour toi et la L2).`
                : "";
            if (!confirm(`Supprimer le module « ${module.nom} » ?${avertissement}`)) return;
            boutonSupprimer.disabled = true;
            try {
                let { error } = await supabaseClient.from("modules").delete().eq("id", module.id);
                if (error) {
                    boutonSupprimer.disabled = false;
                    if (error.code === "23503") {
                        afficherMessage("Des étudiants ont déjà payé ce module : il ne peut pas être supprimé. Tu peux le renommer ou mettre son prix à 0.", "erreur");
                    } else {
                        afficherMessage(`Suppression impossible : ${error.message}`, "erreur");
                    }
                    return;
                }
                afficherMessage(`Le module « ${module.nom} » a été supprimé.`, "succes");
                await chargerTout();
            } catch (e) {
                console.error(e);
                afficherMessage("Erreur réseau. Réessaie dans un instant.", "erreur");
                boutonSupprimer.disabled = false;
            }
        });

        let actions = document.createElement("div");
        actions.className = "gc-actions";
        actions.appendChild(boutonSupprimer);

        carte.append(champs, infos, actions);
        return carte;
    };

    // ---------- Une matière : à quel module appartient-elle ? ----------
    let creerLigneMatiere = (matiere) => {
        let nombreRessources = etat.ressources.filter(r => r.matiere_id === matiere.id).length;

        let carte = document.createElement("div");
        carte.className = "gc-carte";

        let infos = document.createElement("div");
        infos.className = "gc-infos";
        let titre = document.createElement("h4");
        titre.textContent = nomMatiere(matiere);
        let detail = document.createElement("p");
        detail.textContent = `${nombreRessources} ressource${nombreRessources > 1 ? "s" : ""}`;
        infos.append(titre, detail);

        let selection = document.createElement("select");
        selection.className = "gc-select";
        selection.setAttribute("aria-label", `Module de la matière ${nomMatiere(matiere)}`);
        let options = [new Option("Aucun module (verrouillée)", "")];
        etat.modules.forEach(m => options.push(new Option(`${m.nom} (${formaterPrix(m.prix)})`, m.id)));
        selection.replaceChildren(...options);
        selection.value = matiere.module_id || "";

        selection.addEventListener("change", async () => {
            let nouveau = selection.value || null;
            selection.disabled = true;
            try {
                let { data, error } = await supabaseClient
                    .from("matieres")
                    .update({ module_id: nouveau })
                    .eq("id", matiere.id)
                    .select("id");
                if (error) throw error;
                if (!data || data.length === 0) {
                    afficherMessage("Modification refusée : vérifie que ton compte est bien administrateur.", "erreur");
                    selection.value = matiere.module_id || "";
                    selection.disabled = false;
                    return;
                }
                afficherMessage(`« ${nomMatiere(matiere)} » est mise à jour.`, "succes");
                await chargerTout();
            } catch (e) {
                console.error("Erreur Supabase (matière) :", e);
                afficherMessage(`Modification impossible : ${e.message || "réessaie dans un instant"}`, "erreur");
                selection.value = matiere.module_id || "";
                selection.disabled = false;
            }
        });

        carte.append(infos, selection);
        return carte;
    };

    // ---------- Affichage ----------
    let afficher = () => {
        statModules.textContent = etat.modules.length;
        statAcheteurs.textContent = etat.paiements.length;
        statEncaisse.textContent = etat.paiements.reduce((total, p) => total + (p.montant || 0), 0);

        if (etat.modules.length === 0) {
            let vide = document.createElement("p");
            vide.className = "gc-vide";
            vide.textContent = "Aucun module pour le moment : crée le premier ci-dessous.";
            listeModules.replaceChildren(vide);
        } else {
            listeModules.replaceChildren(...etat.modules.map(creerCarteModule));
        }

        let sansModule = etat.matieres.filter(m => !m.module_id);
        if (sansModule.length > 0) {
            alerteSansModule.textContent = `Attention : ${sansModule.map(nomMatiere).join(", ")} n'${sansModule.length > 1 ? "ont" : "a"} aucun module. Ces matières restent verrouillées pour les étudiants (sauf la L2) tant que tu ne les rattaches pas à un module.`;
            alerteSansModule.hidden = false;
        } else {
            alerteSansModule.hidden = true;
        }

        if (etat.matieres.length === 0) {
            let vide = document.createElement("p");
            vide.className = "gc-vide";
            vide.textContent = "Aucune matière dans l'archive.";
            listeMatieresArchive.replaceChildren(vide);
        } else {
            listeMatieresArchive.replaceChildren(...etat.matieres.map(creerLigneMatiere));
        }
    };

    // ---------- Chargement ----------
    let chargerTout = async () => {
        let [reponseModules, reponseMatieres, reponseRessources, reponsePaiements] = await Promise.all([
            supabaseClient.from("modules").select("id, nom, prix, ordre").order("ordre", { ascending: true }).order("nom", { ascending: true }),
            supabaseClient.from("matieres").select("*"),
            supabaseClient.from("ressources").select("id, matiere_id"),
            supabaseClient.from("paiements").select("module_id, montant").eq("statut", "valide").not("module_id", "is", null)
        ]);
        if (reponseModules.error) throw reponseModules.error;
        if (reponseMatieres.error) throw reponseMatieres.error;
        if (reponseRessources.error) throw reponseRessources.error;
        if (reponsePaiements.error) throw reponsePaiements.error;

        etat.modules = reponseModules.data || [];
        etat.matieres = (reponseMatieres.data || []).sort((a, b) => nomMatiere(a).localeCompare(nomMatiere(b), "fr"));
        etat.ressources = reponseRessources.data || [];
        etat.paiements = reponsePaiements.data || [];
        afficher();
    };

    // ---------- Créer un module ----------
    formModule.addEventListener("submit", async (e) => {
        e.preventDefault();
        let nom = nomNouveauModule.value.trim();
        let prix = lirePrix(prixNouveauModule.value);
        if (!nom) {
            afficherMessage("Donne un nom au module.", "erreur");
            return;
        }
        if (prix === null) {
            afficherMessage(`Entre un prix entier entre 0 et ${PRIX_MAX} FCFA.`, "erreur");
            return;
        }

        boutonCreerModule.disabled = true;
        try {
            let ordre = etat.modules.length > 0 ? Math.max(...etat.modules.map(m => m.ordre || 0)) + 1 : 1;
            let { error } = await supabaseClient.from("modules").insert({ nom: nom, prix: prix, ordre: ordre });
            if (error) throw error;
            nomNouveauModule.value = "";
            afficherMessage(`Le module « ${nom} » a été créé. Rattache-lui maintenant ses matières.`, "succes");
            await chargerTout();
        } catch (erreur) {
            console.error("Erreur Supabase (création de module) :", erreur);
            afficherMessage(`Création impossible : ${erreur.message || "réessaie dans un instant"}`, "erreur");
        } finally {
            boutonCreerModule.disabled = false;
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
            montrerErreur("Impossible de charger la page. Vérifie ta connexion, puis réessaie. Si le problème continue, vérifie que la migration des modules a bien été exécutée.");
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
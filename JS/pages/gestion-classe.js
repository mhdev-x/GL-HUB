// ========================================================
// GESTION DE LA CLASSE : demandes d'accès, membres, matières
//
// Réservée à l'administrateur et au responsable de CETTE classe.
// La classe vient de l'adresse (gestion-classe-l1-gl-2026-2027.html), voir classes-nav.js.
//
// Tout passe par des fonctions SQL ou des règles RLS qui vérifient les droits
// côté serveur (accepter_demande, refuser_demande, retirer_membre,
// liste_membres_classe, nommer_responsable) : un responsable ne peut rien
// faire sur une autre classe, même en appelant Supabase directement.
// Tous les textes affichés passent par textContent (jamais innerHTML).
// ========================================================
document.addEventListener("DOMContentLoaded", () => {

    let SLUG_CLASSE = window.GLClasse.slug;
    let LIBELLE_CLASSE = window.GLClasse.config.libelle;

    let vues = {
        chargement: document.querySelector("#vueChargement"),
        connexion: document.querySelector("#vueConnexion"),
        interdit: document.querySelector("#vueInterdit"),
        erreur: document.querySelector("#vueErreur"),
        gestion: document.querySelector("#vueGestion")
    };

    let messageErreurGestion = document.querySelector("#messageErreurGestion");
    let messageGestion = document.querySelector("#messageGestion");
    let texteTitre = document.querySelector("#texteTitre");
    let statDemandes = document.querySelector("#statDemandes");
    let statMembres = document.querySelector("#statMembres");
    let statMatieres = document.querySelector("#statMatieres");
    let listeDemandes = document.querySelector("#listeDemandes");
    let listeMembres = document.querySelector("#listeMembres");
    let listeMatieresClasse = document.querySelector("#listeMatieresClasse");
    let listeHistorique = document.querySelector("#listeHistorique");
    let formMatiere = document.querySelector("#formMatiere");
    let champNomMatiere = document.querySelector("#nomMatiere");
    let boutonAjouterMatiere = document.querySelector("#boutonAjouterMatiere");
    let boutonActualiser = document.querySelector("#boutonActualiser");

    let etat = { utilisateur: null, classe: null, estAdmin: false, matieres: [] };
    let minuteurMessage = null;

    // ---------- Utilitaires ----------
    let montrerVue = (nom) => {
        Object.keys(vues).forEach(cle => { vues[cle].hidden = cle !== nom; });
    };

    let montrerErreur = (message) => {
        messageErreurGestion.textContent = message;
        montrerVue("erreur");
    };

    let afficherMessage = (texte, type) => {
        messageGestion.textContent = texte;
        messageGestion.className = `gc-message ${type}`;
        messageGestion.hidden = false;
        clearTimeout(minuteurMessage);
        minuteurMessage = setTimeout(() => { messageGestion.hidden = true; }, 6000);
    };

    let formaterDate = (dateIso) => {
        return new Date(dateIso).toLocaleDateString("fr-FR", {
            day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
        });
    };

    let messageVide = (texte) => {
        let p = document.createElement("p");
        p.className = "gc-vide";
        p.textContent = texte;
        return p;
    };

    let creerBouton = (classe, icone, texte, auClic) => {
        let bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = classe;
        let i = document.createElement("i");
        i.className = icone;
        bouton.append(i, texte);
        bouton.addEventListener("click", auClic);
        return bouton;
    };

    // Lien WhatsApp construit uniquement à partir de chiffres
    let construireLienWhatsApp = (telephone) => {
        let chiffres = telephone.replace(/\D/g, "");
        if (chiffres.startsWith("00")) chiffres = chiffres.slice(2);
        if (chiffres.length === 9) chiffres = "221" + chiffres;
        return chiffres.length >= 8 ? `https://wa.me/${chiffres}` : null;
    };

    let fabriquerSlug = (nom) => {
        return nom
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 60);
    };

    // ---------- Exécuter une action puis recharger ----------
    let executer = async (boutons, action, messageSucces) => {
        boutons.forEach(b => { b.disabled = true; });
        try {
            let { error } = await action();
            if (error) {
                console.error("Erreur Supabase (gestion de classe) :", error);
                afficherMessage(`Action impossible : ${error.message}`, "erreur");
                boutons.forEach(b => { b.disabled = false; });
                return;
            }
            afficherMessage(messageSucces, "succes");
            await chargerTout();
        } catch (e) {
            console.error(e);
            afficherMessage("Erreur réseau. Réessaie dans un instant.", "erreur");
            boutons.forEach(b => { b.disabled = false; });
        }
    };

    // ---------- Demandes d'accès ----------
    let creerCarteDemande = (demande) => {
        let carte = document.createElement("div");
        carte.className = "gc-carte";

        let infos = document.createElement("div");
        infos.className = "gc-infos";

        let titre = document.createElement("h4");
        titre.textContent = demande.nom_affiche || "Nom non renseigné";
        infos.appendChild(titre);

        // L'adresse e-mail n'est montrée qu'à l'administrateur
        if (etat.estAdmin && demande.email) {
            let ligneEmail = document.createElement("p");
            ligneEmail.textContent = demande.email;
            infos.appendChild(ligneEmail);
        }

        let ligneNumero = document.createElement("div");
        ligneNumero.className = "gc-ligne-numero";
        let numero = document.createElement("span");
        numero.className = "gc-numero";
        numero.textContent = demande.telephone_whatsapp;
        ligneNumero.appendChild(numero);

        ligneNumero.appendChild(creerBouton("gc-bouton gc-bouton-clair gc-petit", "fa-regular fa-copy", "Copier", async () => {
            try {
                await navigator.clipboard.writeText(demande.telephone_whatsapp);
                afficherMessage("Numéro copié.", "succes");
            } catch (_) {
                afficherMessage("Impossible de copier automatiquement le numéro.", "erreur");
            }
        }));

        let lienWhatsApp = construireLienWhatsApp(demande.telephone_whatsapp);
        if (lienWhatsApp) {
            let lien = document.createElement("a");
            lien.className = "gc-bouton gc-bouton-clair gc-petit";
            lien.href = lienWhatsApp;
            lien.target = "_blank";
            lien.rel = "noopener noreferrer";
            let iconeLien = document.createElement("i");
            iconeLien.className = "fa-brands fa-whatsapp";
            lien.append(iconeLien, "Ouvrir dans WhatsApp");
            ligneNumero.appendChild(lien);
        }
        infos.appendChild(ligneNumero);

        let ligneDate = document.createElement("p");
        ligneDate.textContent = `Demande du ${formaterDate(demande.cree_le)}`;
        infos.appendChild(ligneDate);

        let actions = document.createElement("div");
        actions.className = "gc-actions";

        let zoneRefus = document.createElement("div");
        zoneRefus.className = "gc-refus";
        zoneRefus.hidden = true;

        let champMotif = document.createElement("input");
        champMotif.type = "text";
        champMotif.maxLength = 200;
        champMotif.placeholder = "Motif du refus (facultatif, visible par l'étudiant)";
        champMotif.setAttribute("aria-label", "Motif du refus");

        let boutonAccepter, boutonRefuser, boutonConfirmerRefus, boutonAnnuler;
        let tous = () => [boutonAccepter, boutonRefuser, boutonConfirmerRefus, boutonAnnuler];

        boutonConfirmerRefus = creerBouton("gc-bouton gc-bouton-danger", "fa-solid fa-xmark", "Confirmer le refus", () => {
            executer(
                tous(),
                () => supabaseClient.rpc("refuser_demande", {
                    p_demande: demande.id,
                    p_motif: champMotif.value.trim() || null
                }),
                `La demande de ${demande.nom_affiche || "cet étudiant"} a été refusée.`
            );
        });
        boutonAnnuler = creerBouton("gc-bouton gc-bouton-clair", "fa-solid fa-rotate-left", "Annuler", () => {
            zoneRefus.hidden = true;
            champMotif.value = "";
        });
        zoneRefus.append(champMotif, boutonConfirmerRefus, boutonAnnuler);

        boutonAccepter = creerBouton("gc-bouton gc-bouton-ok", "fa-solid fa-check", "Accepter", () => {
            executer(
                tous(),
                () => supabaseClient.rpc("accepter_demande", { p_demande: demande.id }),
                `${demande.nom_affiche || "L'étudiant"} a été accepté.`
            );
        });
        boutonRefuser = creerBouton("gc-bouton gc-bouton-danger", "fa-solid fa-xmark", "Refuser", () => {
            zoneRefus.hidden = false;
            champMotif.focus();
        });

        actions.append(boutonAccepter, boutonRefuser);
        carte.append(infos, actions, zoneRefus);
        return carte;
    };

    // ---------- Membres ----------
    let creerCarteMembre = (membre) => {
        let estMoi = membre.utilisateur_id === etat.utilisateur.id;
        let estResponsable = membre.role_membre === "responsable";
        let nom = membre.nom_membre || "Compte sans nom";

        let carte = document.createElement("div");
        carte.className = "gc-carte";

        let infos = document.createElement("div");
        infos.className = "gc-infos";
        let titre = document.createElement("h4");
        titre.textContent = estMoi ? `${nom} (toi)` : nom;

        let ligneRole = document.createElement("p");
        let badge = document.createElement("span");
        badge.className = `gc-badge ${estResponsable ? "gc-badge-responsable" : "gc-badge-etudiant"}`;
        badge.textContent = estResponsable ? "Responsable" : "Étudiant";
        ligneRole.append(badge, ` Membre depuis le ${formaterDate(membre.date_ajout)}`);
        infos.append(titre, ligneRole);
        carte.appendChild(window.GLTableau.avatar(nom));

        let actions = document.createElement("div");
        actions.className = "gc-actions";
        let boutons = [];

        // Nommer ou retirer un responsable : réservé à l'administrateur
        if (etat.estAdmin) {
            let boutonRole;
            if (estResponsable) {
                boutonRole = creerBouton("gc-bouton gc-bouton-clair gc-petit", "fa-solid fa-user-minus", "Retirer le rôle de responsable", () => {
                    if (!confirm(`Retirer le rôle de responsable à ${nom} ? Il restera membre de la classe.`)) return;
                    executer(
                        boutons,
                        () => supabaseClient.from("membres_classe").update({ role: "etudiant" }).eq("id", membre.membre_id),
                        `${nom} n'est plus responsable.`
                    );
                });
            } else {
                boutonRole = creerBouton("gc-bouton gc-bouton-clair gc-petit", "fa-solid fa-user-tie", "Nommer responsable", () => {
                    if (!confirm(`Nommer ${nom} responsable de la classe ?`)) return;
                    executer(
                        boutons,
                        () => supabaseClient.rpc("nommer_responsable", { p_classe: etat.classe.id, p_user: membre.utilisateur_id }),
                        `${nom} est maintenant responsable.`
                    );
                });
            }
            boutons.push(boutonRole);
            actions.appendChild(boutonRole);
        }

        // Retirer de la classe : pas soi-même, et seul l'admin retire un responsable
        let peutRetirer = etat.estAdmin || (!estMoi && !estResponsable);
        if (peutRetirer) {
            let boutonRetirer = creerBouton("gc-bouton gc-bouton-danger gc-petit", "fa-solid fa-user-xmark", "Retirer de la classe", () => {
                if (!confirm(`Retirer ${nom} de la classe ?\nIl perdra l'accès et devra refaire une demande.`)) return;
                executer(
                    boutons,
                    () => supabaseClient.rpc("retirer_membre", { p_membre: membre.membre_id }),
                    `${nom} a été retiré de la classe.`
                );
            });
            boutons.push(boutonRetirer);
            actions.appendChild(boutonRetirer);
        }

        carte.append(infos, actions);
        return carte;
    };

    // ---------- Matières ----------
    let creerCarteMatiere = (matiere) => {
        let carte = document.createElement("div");
        carte.className = "gc-carte";

        let infos = document.createElement("div");
        infos.className = "gc-infos";
        let titre = document.createElement("h4");
        titre.textContent = matiere.nom;
        infos.appendChild(titre);

        let boutonSupprimer = creerBouton("gc-bouton gc-bouton-danger gc-petit", "fa-solid fa-trash", "Supprimer", () => {
            if (!confirm(`Supprimer la matière « ${matiere.nom} » ?`)) return;
            executer(
                [boutonSupprimer],
                async () => {
                    let resultat = await supabaseClient.from("matieres_classe").delete().eq("id", matiere.id);
                    if (resultat.error && resultat.error.code === "23503") {
                        return { error: { message: "des ressources utilisent encore cette matière. Supprime-les d'abord." } };
                    }
                    return resultat;
                },
                `La matière « ${matiere.nom} » a été supprimée.`
            );
        });

        let actions = document.createElement("div");
        actions.className = "gc-actions";
        actions.appendChild(boutonSupprimer);
        carte.append(infos, actions);
        return carte;
    };

    formMatiere.addEventListener("submit", async (e) => {
        e.preventDefault();
        let nom = champNomMatiere.value.trim();
        let slug = fabriquerSlug(nom);
        if (!nom || !slug) {
            afficherMessage("Donne un nom à la matière.", "erreur");
            return;
        }

        boutonAjouterMatiere.disabled = true;
        try {
            let ordre = etat.matieres.length > 0
                ? Math.max(...etat.matieres.map(m => m.ordre || 0)) + 1
                : 1;

            let { error } = await supabaseClient
                .from("matieres_classe")
                .insert({ classe_id: etat.classe.id, nom: nom, slug: slug, ordre: ordre });

            if (error) {
                console.error("Erreur Supabase (matière) :", error);
                afficherMessage(error.code === "23505" ? "Cette matière existe déjà." : `Ajout impossible : ${error.message}`, "erreur");
                return;
            }
            champNomMatiere.value = "";
            afficherMessage(`La matière « ${nom} » a été ajoutée.`, "succes");
            await chargerTout();
        } catch (erreur) {
            console.error(erreur);
            afficherMessage("Erreur réseau. Réessaie dans un instant.", "erreur");
        } finally {
            boutonAjouterMatiere.disabled = false;
        }
    });

    // ---------- Historique ----------
    let creerCarteHistorique = (demande) => {
        let carte = document.createElement("div");
        carte.className = "gc-carte";

        let infos = document.createElement("div");
        infos.className = "gc-infos";
        let titre = document.createElement("h4");
        titre.textContent = demande.nom_affiche || "Nom non renseigné";
        let ligneDetail = document.createElement("p");
        let dateTraitement = demande.traite_le ? formaterDate(demande.traite_le) : formaterDate(demande.cree_le);
        ligneDetail.textContent = `${demande.telephone_whatsapp} | traitée le ${dateTraitement}`;
        infos.append(titre, ligneDetail);

        if (demande.statut === "refuse" && demande.motif_refus) {
            let ligneMotif = document.createElement("p");
            ligneMotif.textContent = `Motif : ${demande.motif_refus}`;
            infos.appendChild(ligneMotif);
        }

        let badge = document.createElement("span");
        let accepte = demande.statut === "accepte";
        badge.className = `gc-badge ${accepte ? "gc-badge-ok" : "gc-badge-refus"}`;
        badge.textContent = accepte ? "Acceptée" : "Refusée";

        carte.append(infos, badge);
        return carte;
    };

    // ---------- Chargement des données ----------
    let chargerTout = async () => {
        try {
            let [reponseDemandes, reponseMembres, reponseMatieres] = await Promise.all([
                supabaseClient
                    .from("demandes_acces")
                    .select("id, nom_affiche, email, telephone_whatsapp, statut, motif_refus, cree_le, traite_le")
                    .eq("classe_id", etat.classe.id)
                    .order("cree_le", { ascending: false })
                    .limit(200),
                supabaseClient.rpc("liste_membres_classe", { p_classe: etat.classe.id }),
                supabaseClient
                    .from("matieres_classe")
                    .select("id, nom, ordre")
                    .eq("classe_id", etat.classe.id)
                    .order("ordre", { ascending: true })
                    .order("nom", { ascending: true })
            ]);
            if (reponseDemandes.error) throw reponseDemandes.error;
            if (reponseMembres.error) throw reponseMembres.error;
            if (reponseMatieres.error) throw reponseMatieres.error;

            let demandes = reponseDemandes.data || [];
            let membres = reponseMembres.data || [];
            etat.matieres = reponseMatieres.data || [];

            let enAttente = demandes
                .filter(d => d.statut === "en_attente")
                .sort((a, b) => new Date(a.cree_le) - new Date(b.cree_le));   // premier arrivé, premier servi
            let traitees = demandes.filter(d => d.statut !== "en_attente").slice(0, 20);

            statDemandes.textContent = enAttente.length;
            window.GLTableau.compter("demandes", enAttente.length);
            statMembres.textContent = membres.length;
            statMatieres.textContent = etat.matieres.length;

            listeDemandes.replaceChildren(...(enAttente.length === 0
                ? [messageVide("Aucune demande en attente pour le moment.")]
                : enAttente.map(creerCarteDemande)));

            listeMembres.replaceChildren(...(membres.length === 0
                ? [messageVide("Aucun membre pour le moment.")]
                : membres.map(creerCarteMembre)));

            listeMatieresClasse.replaceChildren(...(etat.matieres.length === 0
                ? [messageVide("Aucune matière pour le moment : ajoute la première ci-dessus.")]
                : etat.matieres.map(creerCarteMatiere)));

            listeHistorique.replaceChildren(...(traitees.length === 0
                ? [messageVide("Aucun historique pour le moment.")]
                : traitees.map(creerCarteHistorique)));

        } catch (e) {
            console.error("Erreur de chargement (gestion de classe) :", e);
            listeDemandes.replaceChildren(messageVide(`Erreur de chargement : ${e.message || "réessaie dans un instant"}`));
        }
    };

    boutonActualiser.addEventListener("click", chargerTout);

    // ---------- Décider quelle vue afficher ----------
    let initialiser = async () => {
        montrerVue("chargement");

        try {
            let { data: sessionData } = await supabaseClient.auth.getSession();
            if (!sessionData.session) {
                etat.utilisateur = null;
                montrerVue("connexion");
                return;
            }
            etat.utilisateur = sessionData.session.user;

            let { data: classe, error: erreurClasse } = await supabaseClient
                .from("classes")
                .select("id, nom")
                .eq("slug", SLUG_CLASSE)
                .maybeSingle();
            if (erreurClasse) throw erreurClasse;
            if (!classe) {
                montrerErreur("La classe est introuvable. Contacte l'administrateur.");
                return;
            }
            etat.classe = classe;

            let [reponseMembre, reponseAdmin] = await Promise.all([
                supabaseClient.from("membres_classe").select("role")
                    .eq("classe_id", classe.id).eq("user_id", etat.utilisateur.id).maybeSingle(),
                supabaseClient.from("admins").select("user_id")
                    .eq("user_id", etat.utilisateur.id).maybeSingle()
            ]);
            if (reponseMembre.error) throw reponseMembre.error;
            if (reponseAdmin.error) throw reponseAdmin.error;

            etat.estAdmin = !!reponseAdmin.data;
            let estResponsable = !!reponseMembre.data && reponseMembre.data.role === "responsable";

            if (!etat.estAdmin && !estResponsable) {
                montrerVue("interdit");
                return;
            }

            texteTitre.textContent = `Gérer la classe ${LIBELLE_CLASSE}`;
            montrerVue("gestion");
            await chargerTout();

        } catch (e) {
            console.error(e);
            montrerErreur("Impossible de charger la page. Vérifie ta connexion, puis réessaie.");
        }
    };

    // ---------- Boutons ----------
    document.querySelector("#boutonConnexionGestion").addEventListener("click", () => {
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

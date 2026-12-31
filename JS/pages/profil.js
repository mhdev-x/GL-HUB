document.addEventListener("DOMContentLoaded", async () => {

    let { data: sessionData } = await supabaseClient.auth.getSession();
    let utilisateur = sessionData.session ? sessionData.session.user : null;
    if (!utilisateur) return; // la garde d'accès en haut de page s'en occupe déjà normalement

    let champNom = document.querySelector("#champNom");
    let erreurNom = document.querySelector("#erreurNom");
    let boutonEnregistrerNom = document.querySelector("#boutonEnregistrerNom");

    let champNouveauMdp = document.querySelector("#champNouveauMdp");
    let champConfirmationMdp = document.querySelector("#champConfirmationMdp");
    let erreurMdp = document.querySelector("#erreurMdp");
    let boutonChangerMdp = document.querySelector("#boutonChangerMdp");

    let listeMesRessources = document.querySelector("#listeMesRessources");
    let boutonSupprimerCompte = document.querySelector("#boutonSupprimerCompte");

    // ---------- Pré-remplir le nom actuel ----------
    let infosUtilisateur = utilisateur.user_metadata || {};
    champNom.value = infosUtilisateur.nom || infosUtilisateur.full_name || infosUtilisateur.name || "";

    // ---------- Lier / voir la liaison avec Google ----------
    // Permet à un étudiant déjà inscrit de se connecter ensuite avec le bouton "Google"
    // sur SON compte existant, au lieu d'en créer un nouveau sans le vouloir.
    let texteStatutGoogle = document.querySelector("#texteStatutGoogle");
    let boutonLierGoogle = document.querySelector("#boutonLierGoogle");

    let afficherStatutGoogle = (utilisateurActuel) => {
        let lie = (utilisateurActuel.identities || []).some(i => i.provider === "google");
        if (lie) {
            texteStatutGoogle.replaceChildren();
            let icone = document.createElement("i");
            icone.className = "fa-solid fa-circle-check";
            icone.style.color = "#16a34a";
            texteStatutGoogle.append(icone, " Ton compte Google est lié : tu peux te connecter avec le bouton Google.");
            boutonLierGoogle.style.display = "none";
        } else {
            texteStatutGoogle.textContent = "GL HUB se connecte désormais uniquement avec Google. Lie ton compte Google à ce compte : tu garderas toute ta progression et tes accès.";
            boutonLierGoogle.style.display = "";
        }
    };
    afficherStatutGoogle(utilisateur);

    boutonLierGoogle.addEventListener("click", async () => {
        let contenuOriginal = Array.from(boutonLierGoogle.childNodes);
        boutonLierGoogle.disabled = true;
        let icone = document.createElement("i");
        icone.className = "fa-solid fa-spinner fa-spin";
        boutonLierGoogle.replaceChildren(icone, " Redirection vers Google...");

        let { error } = await supabaseClient.auth.linkIdentity({
            provider: "google",
            options: {
                redirectTo: window.location.origin + window.location.pathname,
                queryParams: { prompt: "select_account" }
            }
        });

        if (error) {
            console.error(error);
            boutonLierGoogle.disabled = false;
            boutonLierGoogle.replaceChildren(...contenuOriginal);
            let message = error.message && error.message.includes("Identity is already linked")
                ? "Ce compte Google est déjà lié à un autre compte GL HUB."
                : "Liaison impossible pour le moment. Réessaie plus tard.";
            afficherToast(message, "fa-solid fa-triangle-exclamation");
        }
        // En cas de succès, Google redirige hors de la page : rien d'autre à faire ici.
    });

    // Après le retour de Google (redirigé sur cette même page), la session est mise à jour :
    // on rafraîchit le statut affiché sans recharger toute la page.
    if (window.location.hash.includes("access_token") || new URLSearchParams(window.location.search).has("error")) {
        let dansLUrl = new URLSearchParams(window.location.search);
        let dansLeHash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        let description = dansLUrl.get("error_description") || dansLeHash.get("error_description");
        window.history.replaceState({}, document.title, window.location.pathname);

        if (description) {
            afficherToast(
                description.includes("Identity is already linked")
                    ? "Ce compte Google est déjà lié à un autre compte GL HUB."
                    : "Liaison Google impossible.",
                "fa-solid fa-triangle-exclamation"
            );
        } else {
            let { data: sessionApres } = await supabaseClient.auth.getSession();
            if (sessionApres.session) {
                afficherStatutGoogle(sessionApres.session.user);
                afficherToast("Compte Google lié avec succès !");
            }
        }
    }

    // ---------- Compte connecté uniquement avec Google : pas de mot de passe GL HUB à gérer ----------
    let identites = utilisateur.identities || [];
    let compteGoogleSeul = identites.some(i => i.provider === "google") && !identites.some(i => i.provider === "email");
    if (compteGoogleSeul) {
        let sectionMdp = boutonChangerMdp.closest("section");
        let note = document.createElement("p");
        note.className = "message-chargement";
        let iconeGoogle = document.createElement("i");
        iconeGoogle.className = "fa-brands fa-google";
        note.append(iconeGoogle, " Ton compte est connecté avec Google : tu n'as pas de mot de passe GL HUB à gérer.");
        sectionMdp.replaceChildren(note);
        let titreMdp = sectionMdp.previousElementSibling; // le <h2> juste avant
        if (titreMdp) {
            let iconeCadenas = document.createElement("i");
            iconeCadenas.className = "fa-solid fa-lock";
            titreMdp.replaceChildren(iconeCadenas, "Mot de passe");
        }

        // L'adresse affichée est celle du compte Google, pas une adresse @gl.com
        document.querySelector('label[for="champEmailInstitutionnel"]').textContent = "Compte Google utilisé";
        document.querySelector("#boutonCopierEmail").style.display = "none";
    }

    // ---------- Un admin ne voit jamais l'option de suppression de compte ----------
    let { data: adminData } = await supabaseClient
        .from("admins")
        .select("user_id")
        .eq("user_id", utilisateur.id)
        .maybeSingle();

    if (adminData) {
        let zoneDanger = document.querySelector("#boutonSupprimerCompte").closest("section");
        let titreZoneDanger = zoneDanger.previousElementSibling; // le <h2> juste avant
        zoneDanger.remove();
        if (titreZoneDanger && titreZoneDanger.classList.contains("section-title")) {
            titreZoneDanger.remove();
        }
    }

    // ---------- Afficher l'adresse de connexion actuelle (copiable) ----------
    let champEmailInstitutionnel = document.querySelector("#champEmailInstitutionnel");
    let boutonCopierEmail = document.querySelector("#boutonCopierEmail");
    champEmailInstitutionnel.value = utilisateur.email || "";

    boutonCopierEmail.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(utilisateur.email || "");
            afficherToast("Adresse copiée dans le presse-papiers.");
        } catch (_) {
            champEmailInstitutionnel.select();
        }
    });

    // ---------- Enregistrer le nouveau nom ----------
    boutonEnregistrerNom.addEventListener("click", async () => {
        let nouveauNom = champNom.value.trim();
        if (!nouveauNom) {
            erreurNom.textContent = "Le nom ne peut pas être vide.";
            return;
        }

        erreurNom.textContent = "";
        boutonEnregistrerNom.disabled = true;
        boutonEnregistrerNom.textContent = "Enregistrement...";

        // On met à jour les deux endroits où le nom est stocké :
        // les metadata Supabase Auth, ET la table "profils" (utilisée par l'admin)
        let { error: erreurAuth } = await supabaseClient.auth.updateUser({ data: { nom: nouveauNom } });
        let { error: erreurProfil } = await supabaseClient.from("profils").update({ nom: nouveauNom }).eq("user_id", utilisateur.id);

        boutonEnregistrerNom.disabled = false;
        boutonEnregistrerNom.textContent = "Enregistrer les modifications";

        if (erreurAuth || erreurProfil) {
            erreurNom.textContent = "Une erreur est survenue. Réessaie.";
            return;
        }

        afficherToast("Nom mis à jour avec succès.");
    });

    // ---------- Changer le mot de passe ----------
    boutonChangerMdp.addEventListener("click", async () => {
        let nouveauMdp = champNouveauMdp.value.trim();
        let confirmation = champConfirmationMdp.value.trim();

        if (!nouveauMdp || !confirmation) {
            erreurMdp.textContent = "Merci de remplir les deux champs.";
            return;
        }
        if (nouveauMdp.length < 6) {
            erreurMdp.textContent = "Le mot de passe doit contenir au moins 6 caractères.";
            return;
        }
        if (nouveauMdp !== confirmation) {
            erreurMdp.textContent = "Les deux mots de passe ne correspondent pas.";
            return;
        }

        erreurMdp.textContent = "";
        boutonChangerMdp.disabled = true;
        boutonChangerMdp.textContent = "Changement en cours...";

        let { error } = await supabaseClient.auth.updateUser({ password: nouveauMdp });

        boutonChangerMdp.disabled = false;
        boutonChangerMdp.textContent = "Changer le mot de passe";

        if (error) {
            erreurMdp.textContent = "Une erreur est survenue. Réessaie.";
            return;
        }

        champNouveauMdp.value = "";
        champConfirmationMdp.value = "";
        afficherToast("Mot de passe changé avec succès.");
    });

    // ---------- Historique : dernières lectures et derniers téléchargements ----------
    let listeLectures = document.querySelector("#listeLectures");
    let listeTelechargements = document.querySelector("#listeTelechargements");

    let remplirListe = (conteneur, evenements, ressourceParId, texteVide, icone) => {
        conteneur.innerHTML = "";

        if (evenements.length === 0) {
            let vide = document.createElement("p");
            vide.className = "message-chargement";
            vide.textContent = texteVide;
            conteneur.appendChild(vide);
            return;
        }

        evenements.forEach(e => {
            let ressource = ressourceParId[e.ressource_id];
            if (!ressource) return;

            let carte = document.createElement("a");
            carte.className = "carte-ressource-perso carte-lien";
            carte.href = ressource.matieres ? `${ressource.matieres.slug}.html` : "index.html";

            let titre = document.createElement("strong");
            let iconeEl = document.createElement("i");
            iconeEl.className = icone;
            titre.append(iconeEl, ` ${ressource.titre}`);

            let details = document.createElement("p");
            let date = new Date(e.dernier_le).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
            let matiere = ressource.matieres ? ressource.matieres.nom : "";
            details.textContent = matiere ? `${matiere} — ${date}` : date;

            carte.append(titre, details);
            conteneur.appendChild(carte);
        });
    };

    let chargerMonHistorique = async () => {
        let { data: evenements, error } = await supabaseClient
            .from("mes_ressources_recentes")
            .select("ressource_id, type_evenement, dernier_le")
            .order("dernier_le", { ascending: false })
            .limit(60);

        if (error) {
            console.error(error);
            listeLectures.innerHTML = `<p class="message-chargement">Erreur de chargement.</p>`;
            listeTelechargements.innerHTML = `<p class="message-chargement">Erreur de chargement.</p>`;
            return;
        }

        let lectures = (evenements || []).filter(e => e.type_evenement === "lecture").slice(0, 10);
        let telechargements = (evenements || []).filter(e => e.type_evenement === "telechargement").slice(0, 10);

        let ids = [...new Set([...lectures, ...telechargements].map(e => e.ressource_id))];
        let ressourceParId = {};

        if (ids.length > 0) {
            let { data: ressources } = await supabaseClient
                .from("ressources")
                .select("id, titre, matieres ( nom, slug )")
                .in("id", ids);
            (ressources || []).forEach(r => { ressourceParId[r.id] = r; });
        }

        remplirListe(listeLectures, lectures, ressourceParId, "Tu n'as encore lu aucune ressource.", "fa-solid fa-book-open");
        remplirListe(listeTelechargements, telechargements, ressourceParId, "Tu n'as encore téléchargé aucune ressource.", "fa-solid fa-download");
    };

    chargerMonHistorique();

    // ---------- Supprimer son compte ----------
    boutonSupprimerCompte.addEventListener("click", () => {
        let voile = document.createElement("div");
        voile.className = "voile visible";

        let modale = document.createElement("div");
        modale.className = "modale visible modale-paiement";
        modale.innerHTML = `
            <button class="bouton-fermer" aria-label="Fermer"><i class="fa-solid fa-xmark"></i></button>
            <h3><i class="fa-solid fa-triangle-exclamation" style="color:#dc2626;"></i> Confirmer la suppression</h3>
            <p class="instructions-paiement">
                Cette action est <strong>définitive</strong>. Ton compte, ton profil, ta progression et ton historique
                seront supprimés pour toujours. Es-tu sûr de vouloir continuer ?
            </p>
            <button class="bouton-danger bouton-pleine-largeur" id="boutonConfirmerSuppression">Oui, supprimer définitivement</button>
            <p class="message-erreur" id="erreurSuppression"></p>
        `;

        document.body.appendChild(voile);
        document.body.appendChild(modale);

        let fermer = () => { voile.remove(); modale.remove(); };
        modale.querySelector(".bouton-fermer").addEventListener("click", fermer);
        voile.addEventListener("click", fermer);

        modale.querySelector("#boutonConfirmerSuppression").addEventListener("click", async (e) => {
            e.target.disabled = true;
            e.target.textContent = "Suppression en cours...";

            let { data, error } = await supabaseClient.functions.invoke("supprimer-mon-compte");

            if (error || !data || !data.succes) {
                document.querySelector("#erreurSuppression").textContent = "Une erreur est survenue. Contacte-nous sur WhatsApp.";
                e.target.disabled = false;
                e.target.textContent = "Oui, supprimer définitivement";
                return;
            }

            await supabaseClient.auth.signOut();
            Object.keys(localStorage).filter((cle) => cle.startsWith("glhubClesIA:")).forEach((cle) => localStorage.removeItem(cle));
            window.location.href = "index.html";
        });
    });
});
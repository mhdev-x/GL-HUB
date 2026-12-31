document.addEventListener("DOMContentLoaded", async () => {

    let listeEnLigne = document.querySelector("#listeEnLigne");
    let listeEtudiants = document.querySelector("#listeEtudiants");
    let statInscrits = document.querySelector("#statInscrits");
    let statEnLigne = document.querySelector("#statEnLigne");
    let boutonDeconnexionAdmin = document.querySelector("#boutonDeconnexionAdmin");
    let badgeMessagesAdmin = document.querySelector("#badgeMessagesAdmin");

    // ---------- Pastille : nombre de messages non lus ----------
    let { data: nombreNonLus } = await supabaseClient.rpc("support_non_lus");
    if (badgeMessagesAdmin && nombreNonLus > 0) {
        badgeMessagesAdmin.textContent = nombreNonLus > 99 ? "99+" : String(nombreNonLus);
        badgeMessagesAdmin.hidden = false;
    }

    boutonDeconnexionAdmin.addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    });

    // ---------- Qui est en ligne maintenant (temps réel) ----------
    let canalPresence = supabaseClient.channel("presence-etudiants", {
        config: { private: true }
    });

    let afficherEtudiantsEnLigne = () => {
        let etat = canalPresence.presenceState();
        let etudiantsConnectes = Object.values(etat).flat();

        statEnLigne.textContent = etudiantsConnectes.length;
        listeEnLigne.innerHTML = "";

        if (etudiantsConnectes.length === 0) {
            listeEnLigne.innerHTML = `<p class="message-chargement">Aucun étudiant en ligne pour le moment.</p>`;
            return;
        }

        etudiantsConnectes.forEach(etudiant => {
            let carte = document.createElement("div");
            carte.className = "carte-etudiant carte-en-ligne";

            let puce = document.createElement("span");
            puce.className = "puce-en-ligne";

            let infos = document.createElement("div");
            let nomEl = document.createElement("strong");
            nomEl.textContent = etudiant.nom || "Étudiant";
            let pageEl = document.createElement("p");
            pageEl.textContent = etudiant.page || "";

            infos.append(nomEl, pageEl);
            carte.append(puce, infos);
            listeEnLigne.appendChild(carte);
        });
    };

    canalPresence
        .on("presence", { event: "sync" }, afficherEtudiantsEnLigne)
        .subscribe();

    // ---------- Charger la liste complète des étudiants inscrits ----------
    let chargerEtudiants = async () => {
        let { data: profils, error } = await supabaseClient
            .from("profils")
            .select("user_id, nom, email, cree_le")
            .order("cree_le", { ascending: false });

        if (error) {
            listeEtudiants.innerHTML = `<p class="message-chargement">Erreur de chargement : ${error.message}</p>`;
            return;
        }

        // On récupère les comptes admin pour les exclure de la liste des étudiants
        let { data: listeAdmins } = await supabaseClient.from("admins").select("user_id");
        let idsAdmins = new Set((listeAdmins || []).map(a => a.user_id));
        let profilsEtudiants = profils.filter(p => !idsAdmins.has(p.user_id));

        statInscrits.textContent = profilsEtudiants.length;
        listeEtudiants.innerHTML = "";

        if (profilsEtudiants.length === 0) {
            listeEtudiants.innerHTML = `<p class="message-chargement">Aucun étudiant inscrit pour le moment.</p>`;
            return;
        }

        profilsEtudiants.forEach(etudiant => {
            let carte = document.createElement("div");
            carte.className = "carte-etudiant";

            let infos = document.createElement("div");

            let nomEl = document.createElement("strong");
            nomEl.textContent = etudiant.nom || "Nom non renseigné";

            let emailEl = document.createElement("p");
            emailEl.textContent = etudiant.email || "";

            let dateEl = document.createElement("p");
            let dateFormatee = new Date(etudiant.cree_le).toLocaleDateString("fr-FR", {
                day: "2-digit", month: "2-digit", year: "numeric"
            });
            dateEl.textContent = `Inscrit le ${dateFormatee}`;

            infos.append(nomEl, emailEl, dateEl);

            let boutonReinitialiser = document.createElement("button");
            boutonReinitialiser.className = "bouton-refuser";
            boutonReinitialiser.style.marginLeft = "10px";
            boutonReinitialiser.innerHTML = `<i class="fa-solid fa-key"></i> Réinitialiser mot de passe`;
            boutonReinitialiser.addEventListener("click", () => reinitialiserMotDePasse(etudiant.user_id, etudiant.nom));

            // Bouton « Écrire » : ouvre la discussion privée avec cet étudiant
            let boutonEcrire = document.createElement("a");
            boutonEcrire.className = "bouton-refuser";
            boutonEcrire.href = "admin-messages.html?etudiant=" + encodeURIComponent(etudiant.user_id);
            boutonEcrire.style.textDecoration = "none";
            boutonEcrire.innerHTML = `<i class="fa-solid fa-comment-dots"></i> Écrire`;

            let blocDroite = document.createElement("div");
            blocDroite.style.display = "flex";
            blocDroite.style.alignItems = "center";
            blocDroite.append(boutonEcrire, boutonReinitialiser);

            carte.append(infos, blocDroite);
            listeEtudiants.appendChild(carte);
        });
    };

    // ---------- Réinitialiser le mot de passe d'un étudiant ----------
    let reinitialiserMotDePasse = async (userIdEtudiant, nomEtudiant) => {
        let nouveauMdp = prompt(`Nouveau mot de passe pour ${nomEtudiant || "cet étudiant"} (6 caractères minimum) :`);
        if (!nouveauMdp) return;

        if (nouveauMdp.length < 6) {
            alert("Le mot de passe doit contenir au moins 6 caractères.");
            return;
        }

        let { data, error } = await supabaseClient.functions.invoke("reinitialiser-mot-de-passe-etudiant", {
            body: { user_id_etudiant: userIdEtudiant, nouveau_mot_de_passe: nouveauMdp }
        });

        if (error || !data || !data.succes) {
            alert("Erreur lors de la réinitialisation.");
            return;
        }

        alert(`Mot de passe réinitialisé. Communique-le à ${nomEtudiant || "l'étudiant"} de façon sécurisée.`);
    };

    chargerEtudiants();
});
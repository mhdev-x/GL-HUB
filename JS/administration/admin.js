document.addEventListener("DOMContentLoaded", () => {

    let listeEnLigne = document.querySelector("#listeEnLigne");
    let listeEtudiants = document.querySelector("#listeEtudiants");
    let listeClasses = document.querySelector("#listeClasses");
    let graphique = document.querySelector("#graphiqueInscriptions");
    let boutonDeconnexionAdmin = document.querySelector("#boutonDeconnexionAdmin");
    let badgeMessagesAdmin = document.querySelector("#badgeMessagesAdmin");

    // Page d'administration de chaque niveau ; les classes et leurs années viennent de la base
    const NIVEAUX = {
        "l1-gl": { nom: "L1 Génie Logiciel", page: "admin-l1.html" },
        "l2-gl": { nom: "L2 Génie Logiciel", page: "admin-l2.html" }
    };
    const NB_SEMAINES = 8;

    // ---------- Petits outils (textContent : aucun texte reçu n'est lu comme du HTML) ----------
    let creer = (balise, classe, texte) => {
        let element = document.createElement(balise);
        if (classe) element.className = classe;
        if (texte !== undefined) element.textContent = texte;
        return element;
    };
    let ecrire = (id, texte) => { document.querySelector(id).textContent = texte; };
    let accorder = (nombre, mot) => `${nombre} ${mot}${nombre > 1 ? "s" : ""}`;
    let messageVide = (texte) => creer("p", "message-chargement", texte);

    let aujourdhui = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    ecrire("#dateDuJour", aujourdhui.charAt(0).toUpperCase() + aujourdhui.slice(1));

    boutonDeconnexionAdmin.addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    });

    // ---------- Messages non lus ----------
    let chargerMessages = async () => {
        let { data: nombreNonLus, error } = await supabaseClient.rpc("support_non_lus");
        if (error) return;
        ecrire("#statMessages", nombreNonLus || 0);
        if (badgeMessagesAdmin && nombreNonLus > 0) {
            badgeMessagesAdmin.textContent = nombreNonLus > 99 ? "99+" : String(nombreNonLus);
            badgeMessagesAdmin.hidden = false;
        }
    };

    // ---------- Qui est en ligne maintenant (temps réel) ----------
    let canalPresence = supabaseClient.channel("presence-etudiants", {
        config: { private: true }
    });

    let afficherEtudiantsEnLigne = () => {
        let etudiantsConnectes = Object.values(canalPresence.presenceState()).flat();
        ecrire("#statEnLigne", etudiantsConnectes.length);

        if (etudiantsConnectes.length === 0) {
            listeEnLigne.replaceChildren(messageVide("Aucun étudiant en ligne pour le moment."));
            return;
        }
        listeEnLigne.replaceChildren(...etudiantsConnectes.map(etudiant => {
            let nom = etudiant.nom || "Étudiant";
            let infos = creer("div");
            infos.append(creer("strong", "", nom));
            if (etudiant.page) infos.append(creer("p", "", etudiant.page));
            let bloc = creer("div", "personne-en-ligne");
            bloc.append(window.GLTableau.avatar(nom), infos);
            return bloc;
        }));
    };

    canalPresence
        .on("presence", { event: "sync" }, afficherEtudiantsEnLigne)
        .subscribe();

    // ---------- Classes : membres, demandes et dépôts en attente ----------
    let chargerClasses = async () => {
        let [classes, membres, demandes, depots] = await Promise.all([
            supabaseClient.from("classes").select("id, slug"),
            supabaseClient.from("membres_classe").select("classe_id"),
            supabaseClient.from("demandes_acces").select("classe_id").eq("statut", "en_attente"),
            supabaseClient.from("depots").select("classe_id").eq("statut", "en_attente")
        ]);
        let erreur = classes.error || membres.error || demandes.error || depots.error;
        if (erreur) {
            console.error("Erreur de chargement (classes) :", erreur);
            listeClasses.replaceChildren(messageVide("Impossible de charger les classes. Recharge la page."));
            return;
        }

        // L'année en cours en premier, puis les archives
        let lignes = classes.data
            .map(c => ({ id: c.id, slug: c.slug, annee: c.slug.slice(-9), ...NIVEAUX[c.slug.slice(0, -10)] }))
            .filter(c => c.page)
            .sort((a, b) => b.annee.localeCompare(a.annee) || a.slug.localeCompare(b.slug));
        let anneeEnCours = lignes.length ? lignes[0].annee : null;

        let totalDemandes = 0;
        let totalDepots = 0;
        listeClasses.replaceChildren(...lignes.map(classe => {
            let combien = (reponse) => reponse.data.filter(l => l.classe_id === classe.id).length;
            let nbDemandes = combien(demandes);
            let nbDepots = combien(depots);
            totalDemandes += nbDemandes;
            totalDepots += nbDepots;

            let infos = creer("div");
            infos.append(creer("strong", "", classe.nom), creer("span", "detail", `${classe.annee.replace("-", "–")}, ${accorder(combien(membres), "membre")}`));
            let aFaire = nbDemandes + nbDepots;
            let lien = creer("a", "ligne-classe");
            lien.href = `${classe.page}?classe=${classe.slug}`;
            lien.append(infos, creer("span", `etat${aFaire ? " a-faire" : ""}`, aFaire ? `${aFaire} à traiter` : classe.annee === anneeEnCours ? "À jour" : "Archive"));
            return lien;
        }));

        ecrire("#statATraiter", totalDemandes + totalDepots);
        ecrire("#detailATraiter", totalDemandes + totalDepots === 0
            ? "Tout est à jour"
            : `${accorder(totalDemandes, "demande")}, ${accorder(totalDepots, "dépôt")}`);

        if (!anneeEnCours) return;
        let recentes = lignes.filter(c => c.annee === anneeEnCours).map(c => c.id);
        let utilisee = [membres, demandes, depots].some(r => r.data.some(l => recentes.includes(l.classe_id)));
        afficherAnnee(anneeEnCours, !utilisee && lignes.some(c => c.annee !== anneeEnCours));
    };

    // ---------- Année scolaire (fonctions SQL nouvelle_annee et annuler_annee) ----------
    // L'année suivante se crée à partir du 1er juillet. Annuler n'est proposé que si elle est vide.
    let blocAnnee = document.querySelector("#blocAnnee");

    let changerAnnee = async (bouton, fonction, annee, question, succes) => {
        if (!confirm(question)) return;
        bouton.disabled = true;
        let { error } = await supabaseClient.rpc(fonction, { p_annee: annee });
        if (error) {
            console.error("Année scolaire :", error);
            bouton.disabled = false;
            // P0001 : refus expliqué par la base
            afficherMessageAnnee(error.code === "P0001" ? `${error.message}.` : "L'opération n'a pas marché, rien n'a changé. Réessaie plus tard.", "erreur");
            return;
        }
        await chargerClasses();
        afficherMessageAnnee(succes, "succes");
    };

    let afficherMessageAnnee = (texte, type) => {
        let message = document.querySelector("#messageAnnee");
        message.textContent = texte;
        message.className = `message-admin-l2 ${type}`;
        message.hidden = false;
    };

    let afficherAnnee = (enCours, annulable) => {
        let debut = Number(enCours.slice(0, 4)) + 1;
        let suivante = `${debut}-${debut + 1}`;
        let lisible = (annee) => annee.replace("-", "–");
        let ouvert = new Date() >= new Date(debut, 6, 1);

        let creation = creerBouton("button", "bouton-mini", "fa-calendar-plus", "Nouvelle année scolaire");
        creation.type = "button";
        creation.disabled = !ouvert;
        creation.addEventListener("click", () => changerAnnee(creation, "nouvelle_annee", suivante,
            `Créer les classes ${lisible(suivante)} ?\n\n`
            + `- Les classes ${lisible(enCours)} passent en archive. Leurs étudiants gardent l'accès à leurs cours.\n`
            + "- Les nouvelles classes ont les mêmes matières, sans étudiant, responsable ni document.\n"
            + "- Chaque étudiant demande l'accès à sa nouvelle classe.",
            `Les classes ${lisible(suivante)} sont prêtes. Nomme leurs responsables quand ils auront rejoint leur classe.`));

        let actions = creer("div", "actions-paiement");
        actions.append(creation);
        if (annulable) {
            let annulation = creerBouton("button", "bouton-mini bouton-mini-danger", "fa-rotate-left", `Annuler ${lisible(enCours)}`);
            annulation.type = "button";
            annulation.addEventListener("click", () => changerAnnee(annulation, "annuler_annee", enCours,
                `Supprimer les classes ${lisible(enCours)}, encore vides ?\nL'année précédente redevient l'année en cours.`,
                `Les classes ${lisible(enCours)} sont supprimées.`));
            actions.append(annulation);
        }
        blocAnnee.replaceChildren(
            creer("p", "detail", ouvert
                ? `Année en cours : ${lisible(enCours)}. Tu peux préparer ${lisible(suivante)}.`
                : `Année en cours : ${lisible(enCours)}. L'année ${lisible(suivante)} se prépare à partir du 1er juillet ${debut}.`),
            actions);
    };

    // ---------- Inscriptions par semaine (du lundi au dimanche) ----------
    let afficherInscriptions = (etudiants) => {
        let lundi = new Date();
        lundi.setHours(0, 0, 0, 0);
        lundi.setDate(lundi.getDate() - (lundi.getDay() + 6) % 7);

        let semaines = Array.from({ length: NB_SEMAINES }, (_, i) => {
            let debut = new Date(lundi);
            debut.setDate(debut.getDate() - 7 * (NB_SEMAINES - 1 - i));
            let fin = new Date(debut);
            fin.setDate(fin.getDate() + 7);
            return { debut, nombre: etudiants.filter(e => new Date(e.cree_le) >= debut && new Date(e.cree_le) < fin).length };
        });
        let maximum = Math.max(...semaines.map(s => s.nombre));
        let rangMaximum = semaines.findIndex(s => s.nombre === maximum);
        let derniere = semaines.length - 1;

        graphique.replaceChildren(...semaines.map((semaine, i) => {
            let zone = creer("div", "zone-barre");
            zone.setAttribute("aria-hidden", "true");
            // Valeur écrite sur la plus haute barre et sur la semaine en cours ; les autres au survol
            if (semaine.nombre > 0 && (i === rangMaximum || i === derniere)) zone.append(creer("span", "valeur", semaine.nombre));
            if (semaine.nombre > 0) {
                let barre = creer("div", "barre");
                barre.style.height = `${semaine.nombre / maximum * 82}%`;
                zone.append(barre);
            }
            let date = semaine.debut.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
            let etiquette = creer("span", "semaine", semaine.debut.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }));
            etiquette.setAttribute("aria-hidden", "true");

            let ligne = creer("li");
            ligne.tabIndex = 0;
            ligne.append(zone, etiquette, creer("span", "bulle", `Semaine du ${date} : ${accorder(semaine.nombre, "inscription")}`));
            ligne.setAttribute("aria-label", `Semaine du ${date} : ${accorder(semaine.nombre, "inscription")}`);
            return ligne;
        }));

        let cetteSemaine = semaines[derniere].nombre;
        ecrire("#detailInscrits", cetteSemaine ? `Dont ${cetteSemaine} cette semaine` : "Aucun nouveau cette semaine");
    };

    // ---------- Charger la liste complète des étudiants inscrits ----------
    let creerBouton = (balise, classe, icone, texte) => {
        let bouton = creer(balise, classe);
        bouton.append(creer("i", `fa-solid ${icone}`), texte);
        return bouton;
    };

    let creerCarteEtudiant = (etudiant) => {
        let infos = creer("div", "infos-etudiant");
        infos.append(
            creer("strong", "", etudiant.nom || "Nom non renseigné"),
            creer("p", "", etudiant.email || ""),
            creer("p", "", `Inscrit le ${new Date(etudiant.cree_le).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })}`)
        );

        // « Écrire » ouvre la discussion privée avec cet étudiant
        let boutonEcrire = creerBouton("a", "bouton-mini", "fa-comment-dots", "Écrire");
        boutonEcrire.href = "admin-messages.html?etudiant=" + encodeURIComponent(etudiant.user_id);

        let boutonReinitialiser = creerBouton("button", "bouton-mini", "fa-key", "Réinitialiser mot de passe");
        boutonReinitialiser.type = "button";
        boutonReinitialiser.addEventListener("click", () => reinitialiserMotDePasse(etudiant.user_id, etudiant.nom));

        let actions = creer("div", "actions-paiement");
        actions.append(boutonEcrire, boutonReinitialiser);

        let carte = creer("div", "carte-etudiant");
        carte.append(window.GLTableau.avatar(etudiant.nom || etudiant.email), infos, actions);
        return carte;
    };

    let chargerEtudiants = async () => {
        let [{ data: profils, error }, { data: listeAdmins }] = await Promise.all([
            supabaseClient.from("profils").select("user_id, nom, email, cree_le").order("cree_le", { ascending: false }),
            supabaseClient.from("admins").select("user_id")
        ]);

        if (error) {
            listeEtudiants.replaceChildren(messageVide(`Erreur de chargement : ${error.message}`));
            graphique.replaceChildren(creer("li", "message-chargement", "Données indisponibles."));
            return;
        }

        // Les comptes admin ne sont pas des étudiants
        let idsAdmins = new Set((listeAdmins || []).map(a => a.user_id));
        let etudiants = profils.filter(p => !idsAdmins.has(p.user_id));

        ecrire("#statInscrits", etudiants.length);
        afficherInscriptions(etudiants);
        listeEtudiants.replaceChildren(...(etudiants.length === 0
            ? [messageVide("Aucun étudiant inscrit pour le moment.")]
            : etudiants.map(creerCarteEtudiant)));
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

    chargerMessages();
    chargerClasses();
    chargerEtudiants();
});
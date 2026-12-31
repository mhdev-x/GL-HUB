// ========================================================
// PRÉVENIR LA CLASSE : publier un devoir, un TD à rendre, un examen ou une information
//
// Réservé au responsable de la classe et à l'administrateur (vérifié aussi en base, RLS).
// La base prévient la classe elle-même à chaque ajout, changement ou annulation, et
// envoie les rappels. Annulée, une annonce reste dans l'historique ; seul l'administrateur peut la supprimer.
// ========================================================
document.addEventListener("DOMContentLoaded", () => {

    const A = window.GLAnnonces;
    const { el } = A;
    const zoneEtat = document.querySelector("#etatAnnoncer");
    const espace = document.querySelector("#espaceAnnoncer");
    const formulaire = document.querySelector("#formAnnonce");
    const champs = Object.fromEntries(["matiere", "titre", "date", "heure", "lieu", "details", "veille", "semaine"]
        .map((nom) => [nom, document.querySelector(`#annonce-${nom}`)]));
    const erreur = document.querySelector("#erreurAnnonce");
    const apercu = document.querySelector("#apercuAnnonce");
    const boutonPublier = document.querySelector("#boutonPublier");
    const boutonAbandonner = document.querySelector("#boutonAbandonner");
    const titreFormulaire = document.querySelector("#titreFormulaire");
    const listePubliees = document.querySelector("#listePubliees");
    const config = window.GLClasse.config;

    // Ce qui change dans le formulaire selon le type
    const FORMES = {
        devoir: { nouveau: "Nouveau devoir", exemple: "Chapitres 1 à 3", date: "Date", heure: "Heure de début", lieu: "Salle (facultatif)", aide: "Épreuve en classe, surveillée. Rien à rendre." },
        td: { nouveau: "Nouveau TD à rendre", exemple: "TD 4 : arbres binaires", date: "À rendre le", heure: "Heure limite", lieu: "Où le rendre (facultatif)", aide: "Travail donné par le professeur, à rendre avant cette date." },
        examen: { nouveau: "Nouvel examen", exemple: "Examen de Python", date: "Date", heure: "Heure de début", lieu: "Salle (facultatif)", aide: "Examen de la session, avec sa date et son heure." },
        info: { nouveau: "Information", exemple: "Cours déplacé en salle A1", date: "Date", heure: "Heure", lieu: "Salle ou lieu (facultatif)", aide: "Tout autre message utile à la classe." }
    };
    const etat = { type: "devoir", classe: null, matieres: [], donnees: null, modifiee: null };
    const deux = (n) => String(n).padStart(2, "0");
    const cleDuJour = (d) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;

    document.querySelector("#surtitreAnnoncer").textContent = `${config.libelle}, ${config.annee.replace("-", "–")}`;

    // ---------- Formulaire ----------
    const echeanceSaisie = () => champs.date.value && champs.heure.value ? new Date(`${champs.date.value}T${champs.heure.value}`) : null;

    const afficherApercu = () => {
        const matiere = etat.matieres.find((m) => m.id === champs.matiere.value);
        const date = echeanceSaisie();
        // Mêmes textes que la notification écrite par la base (notifier_annonce_classe)
        const titre = champs.titre.value.trim() || "Titre";
        const quand = date ? `${etat.type === "td" ? "à rendre " : ""}${A.jour(date)} à ${A.heure(date)}` : "";
        const corps = [matiere && window.GLMatieres.nom(matiere.nom), quand, champs.lieu.value.trim()].filter(Boolean).join(", ");
        apercu.replaceChildren(
            el("strong", "", `${FORMES[etat.type].nouveau} : ${titre}`),
            el("span", "", corps.charAt(0).toUpperCase() + corps.slice(1)));
    };

    const choisirType = (type) => {
        etat.type = type;
        document.querySelectorAll("[data-type]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.type === type)));
        champs.matiere.required = type !== "info";
        champs.matiere.options[0].textContent = type === "info" ? "Toute la classe" : "Choisir une matière";
        champs.titre.placeholder = `Ex. : ${FORMES[type].exemple}`;
        document.querySelector("#libelleDate").textContent = FORMES[type].date;
        document.querySelector("#libelleHeure").textContent = FORMES[type].heure;
        document.querySelector("#libelleLieu").textContent = FORMES[type].lieu;
        document.querySelector("#aideType").textContent = FORMES[type].aide;
        if (!etat.modifiee) champs.semaine.checked = type === "examen" || type === "devoir";      // à réviser à l'avance
        afficherApercu();
    };

    const viderFormulaire = () => {
        etat.modifiee = null;
        formulaire.reset();
        erreur.textContent = "";
        titreFormulaire.textContent = "Nouvelle annonce";
        boutonPublier.textContent = "Publier et prévenir la classe";
        boutonAbandonner.hidden = true;
        choisirType(etat.type);
    };

    const modifier = (a) => {
        const date = A.quand(a);
        etat.modifiee = a;
        choisirType(a.type);
        champs.matiere.value = a.matiere_id || "";
        champs.titre.value = a.titre;
        champs.date.value = cleDuJour(date);
        champs.heure.value = `${deux(date.getHours())}:${deux(date.getMinutes())}`;
        champs.lieu.value = a.lieu || "";
        champs.details.value = a.details || "";
        champs.veille.checked = a.rappel_veille;
        champs.semaine.checked = a.rappel_semaine;
        titreFormulaire.textContent = "Modifier l'annonce";
        boutonPublier.textContent = "Enregistrer et prévenir la classe";
        boutonAbandonner.hidden = false;
        erreur.textContent = "";
        afficherApercu();
        titreFormulaire.scrollIntoView({ block: "center" });
        champs.titre.focus({ preventScroll: true });
    };

    formulaire.addEventListener("input", afficherApercu);
    document.querySelectorAll("[data-type]").forEach((b) => b.addEventListener("click", () => choisirType(b.dataset.type)));
    boutonAbandonner.addEventListener("click", viderFormulaire);

    formulaire.addEventListener("submit", async (evenement) => {
        evenement.preventDefault();
        const date = echeanceSaisie();
        const refus = (texte, champ) => { erreur.textContent = texte; champ.focus(); };
        erreur.textContent = "";
        if (champs.matiere.required && !champs.matiere.value) return refus("Choisis la matière.", champs.matiere);
        if (!champs.titre.value.trim()) return refus("Écris un titre.", champs.titre);
        if (!champs.date.value) return refus("Indique la date.", champs.date);
        if (!champs.heure.value) return refus("Indique l'heure.", champs.heure);
        if (date < new Date()) return refus("Cette date est déjà passée.", champs.date);

        const ligne = {
            type: etat.type,
            matiere_id: champs.matiere.value || null,
            titre: champs.titre.value.trim(),
            echeance: date.toISOString(),
            lieu: champs.lieu.value.trim() || null,
            details: champs.details.value.trim() || null,
            rappel_veille: champs.veille.checked,
            rappel_semaine: champs.semaine.checked
        };
        boutonPublier.disabled = true;
        try {
            const { error } = etat.modifiee
                ? await supabaseClient.from("annonces_classe").update(ligne).eq("id", etat.modifiee.id)
                : await supabaseClient.from("annonces_classe").insert({ ...ligne, classe_id: etat.classe.id });
            if (error) throw error;
        } catch (e) {
            console.error("Annonce :", e);
            erreur.textContent = "Publication impossible pour le moment. Rien n'a été envoyé : réessaie dans un instant.";
            return;
        } finally {
            boutonPublier.disabled = false;
        }
        A.prevenir(etat.modifiee ? "Annonce modifiée, la classe est prévenue." : "Annonce publiée, la classe est prévenue.");
        viderFormulaire();
        rafraichir();
    });

    // ---------- Déjà publié ----------
    const annuler = async (a, bouton) => {
        if (!confirm(`Annuler « ${a.titre} » ?\nLa classe sera prévenue et l'annonce restera dans l'historique.`)) return;
        bouton.disabled = true;
        const { error } = await supabaseClient.from("annonces_classe").update({ statut: "annule" }).eq("id", a.id);
        if (error) {
            console.error("Annonce :", error);
            bouton.disabled = false;
            A.prevenir("Annulation impossible pour le moment. Réessaie dans un instant.");
            return;
        }
        if (etat.modifiee && etat.modifiee.id === a.id) viderFormulaire();
        A.prevenir("Annonce annulée, la classe est prévenue.");
        rafraichir();
    };

    const afficherListe = () => {
        const lignes = A.aVenir(etat.donnees.liste).map((a) => {
            const date = A.quand(a);
            const changer = A.bouton("bouton-mini-l2", "Modifier");
            changer.setAttribute("aria-label", `Modifier : ${a.titre}`);
            changer.addEventListener("click", () => modifier(a));
            const retirer = A.bouton("bouton-mini-l2", "Annuler");
            retirer.setAttribute("aria-label", `Annuler : ${a.titre}`);
            retirer.addEventListener("click", () => annuler(a, retirer));
            const boutons = [changer, retirer];
            if (etat.classe.estAdmin) {
                const effacer = A.bouton("bouton-mini-l2 bouton-supprimer-annonce", "Supprimer");
                effacer.setAttribute("aria-label", `Supprimer : ${a.titre}`);
                effacer.addEventListener("click", async () => {
                    effacer.disabled = true;
                    const fait = await A.supprimer(a);
                    effacer.disabled = false;
                    if (!fait) return;
                    if (etat.modifiee && etat.modifiee.id === a.id) viderFormulaire();
                    rafraichir();
                });
                boutons.push(effacer);
            }
            return el("li", "annonce-publiee",
                el("div", "", el("strong", "", a.titre), el("span", "", `${A.TYPES[a.type].nom}, ${A.jour(date)}, ${A.heure(date)}`)),
                el("div", "actions-publiee", ...boutons));
        });
        listePubliees.replaceChildren(...(lignes.length ? lignes : [el("li", "message-chargement", "Rien à venir pour l'instant.")]));
    };

    const rafraichir = async () => {
        try {
            etat.donnees = await A.charger(etat.classe.id, utilisateur);
            afficherListe();
        } catch (e) {
            console.error("Annonces :", e);
        }
    };

    // ---------- Chargement ----------
    const montrerEtat = (titre, texte, action) => {
        espace.hidden = true;
        zoneEtat.hidden = false;
        zoneEtat.replaceChildren(...(titre ? [el("h2", "", titre)] : []), el("p", "", texte), ...(action ? [action] : []));
    };

    const charger = async (session, estActuel) => {
        if (!session) {
            const b = A.bouton("bouton-accent", "Se connecter");
            b.addEventListener("click", () => window.ouvrirModaleAuth && window.ouvrirModaleAuth());
            return montrerEtat("Connecte-toi pour continuer", "Cette page permet au responsable de prévenir sa classe.", b);
        }
        montrerEtat("", "Vérification de ton compte…");
        try {
            const classe = await window.GLClasse.trouver(session.user.id, window.GLClasse.slug);
            if (!estActuel()) return;
            if (!classe || !classe.peutGerer) {
                const lien = el("a", "bouton-accent", "Voir les infos de la classe");
                lien.href = window.GLClasse.url("infos.html");
                return montrerEtat("Réservé au responsable de classe", "Ton compte n'a pas accès à cette page.", lien);
            }
            const [donnees, matieres] = await Promise.all([
                A.charger(classe.id, session.user.id),
                supabaseClient.from("matieres_classe").select("id, nom, slug, ordre").eq("classe_id", classe.id)
                    .order("ordre", { ascending: true }).order("nom", { ascending: true })
            ]);
            if (matieres.error) throw matieres.error;
            if (!estActuel()) return;
            if (!donnees.disponible) {
                return montrerEtat("Bientôt disponible", "La publication des devoirs, des TD à rendre, des examens et des informations n'est pas encore activée.");
            }
            etat.classe = classe;
            etat.matieres = matieres.data;
            etat.donnees = donnees;
            champs.matiere.replaceChildren(new Option("", ""), ...matieres.data.map((m) => new Option(window.GLMatieres.nom(m.nom), m.id)));
            champs.date.min = cleDuJour(new Date());
            zoneEtat.hidden = true;
            espace.hidden = false;
            viderFormulaire();
            afficherListe();
        } catch (e) {
            console.error("Prévenir la classe :", e);
            if (!estActuel()) return;
            const b = A.bouton("bouton-accent", "Réessayer");
            b.addEventListener("click", () => charger(session, estActuel));
            montrerEtat("Un problème est survenu", "Impossible de charger la page. Vérifie ta connexion, puis réessaie.", b);
        }
    };

    let utilisateur;
    supabaseClient.auth.onAuthStateChange((_evenement, session) => {
        const id = session ? session.user.id : null;
        if (id === utilisateur) return;
        utilisateur = id;
        setTimeout(() => charger(session, () => utilisateur === id), 0);
    });
});

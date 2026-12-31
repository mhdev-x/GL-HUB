// ========================================================
// ANNONCES DE CLASSE - GL HUB : devoirs, TD à rendre, examens et informations
//  - devoir : épreuve en classe, surveillée, à une date et une heure. Rien à rendre.
//  - td     : travail donné par le professeur, à rendre avant une date (case « Fait »).
// Utilisé par l'accueil, Infos, Semaine, Matières et Prévenir la classe
// (styles : STYLES/commun/annonces.css).
//
// Tables Supabase :
//  - annonces_classe : une ligne par annonce. Rien n'est effacé : une annonce passée ou
//    annulée devient l'historique de la classe.
//  - annonces_faites : « Fait », propre à chaque étudiant.
// La protection est en base (RLS) : ici on affiche seulement ce que Supabase renvoie.
// Tout texte passe par textContent (jamais innerHTML).
// ========================================================
window.GLAnnonces = (() => {

    const TYPES = {
        devoir: { nom: "Devoir", pluriel: "Devoirs", icone: "fa-file-pen", forme: "En classe, avec surveillance" },
        td: { nom: "TD à rendre", pluriel: "TD à rendre", icone: "fa-file-arrow-up" },
        examen: { nom: "Examen", pluriel: "Examens", icone: "fa-stopwatch" },
        info: { nom: "Information", pluriel: "Informations", icone: "fa-bullhorn" }
    };
    const COLONNES = "id, classe_id, matiere_id, type, titre, details, lieu, echeance, statut, rappel_veille, rappel_semaine, cree_le, modifie_le";

    // ---------- Petits outils ----------
    const el = (balise, classe, ...contenu) => {
        const element = document.createElement(balise);
        if (classe) element.className = classe;
        element.append(...contenu);
        return element;
    };
    const icone = (nom) => {
        const i = el("i", `fa-solid ${nom}`);
        i.setAttribute("aria-hidden", "true");
        return i;
    };
    const bouton = (classe, ...contenu) => {
        const b = el("button", classe, ...contenu);
        b.type = "button";
        return b;
    };
    const simplifier = (texte) => String(texte || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const prevenir = (texte, icone) => { if (window.afficherToast) window.afficherToast(texte, icone); };

    // ---------- Dates (heure de l'appareil) ----------
    const heure = (date) => {
        const minutes = date.getMinutes();
        return `${date.getHours()} h${minutes ? ` ${String(minutes).padStart(2, "0")}` : ""}`;
    };
    const jour = (date, avecAnnee) => date.toLocaleDateString("fr-FR",
        { weekday: "long", day: "numeric", month: "long", ...(avecAnnee && { year: "numeric" }) });
    const ecart = (date) => {
        const minuit = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
        return Math.round((minuit(date) - minuit(new Date())) / 864e5);
    };
    const dans = (date) => {
        const n = ecart(date);
        if (n === 0) return "Aujourd'hui";
        if (n === 1) return "Demain";
        if (n === -1) return "Hier";
        return n > 0 ? `Dans ${n} jours` : `Il y a ${-n} jours`;
    };
    const quand = (a) => new Date(a.echeance);
    // Titre court avec sa nature, là où le type n'est pas écrit : « Devoir : Arbres », « À rendre : TD 4 »
    const intitule = (a) => {
        const nature = a.type === "devoir" ? "Devoir" : a.type === "td" ? "À rendre" : "";
        return nature && !simplifier(a.titre).startsWith(simplifier(nature)) ? `${nature} : ${a.titre}` : a.titre;
    };
    const estPassee = (a) => a.statut === "annule" || quand(a) < new Date();

    // ---------- Données ----------
    const tableAbsente = (erreur) => ["PGRST205", "42P01"].includes(erreur && erreur.code);

    // Donne { liste, faites, disponible }. disponible = false tant que les tables n'existent pas.
    const charger = async (classeId, idUtilisateur) => {
        const [annonces, faites] = await Promise.all([
            supabaseClient.from("annonces_classe").select(COLONNES).eq("classe_id", classeId).order("echeance", { ascending: true }),
            supabaseClient.from("annonces_faites").select("annonce_id").eq("user_id", idUtilisateur)
        ]);
        const erreur = annonces.error || faites.error;
        if (erreur && tableAbsente(erreur)) return { liste: [], faites: new Set(), disponible: false };
        if (erreur) throw erreur;
        return { liste: annonces.data, faites: new Set(faites.data.map((f) => f.annonce_id)), disponible: true };
    };

    const aVenir = (liste) => liste.filter((a) => !estPassee(a));
    const passees = (liste) => liste.filter(estPassee).reverse();

    // ---------- Affichage ----------
    // options : { faites, matieres (Map id -> matière), idUtilisateur, adresse(matiere), apres(), supprimee(annonce) }
    const nomMatiere = (a, options) => {
        const m = a.matiere_id && options.matieres.get(a.matiere_id);
        return m ? window.GLMatieres.nom(m.nom) : "";
    };

    const basculerFait = async (a, options) => {
        const fait = !options.faites.has(a.id);
        const requete = supabaseClient.from("annonces_faites");
        const { error } = fait
            ? await requete.insert({ annonce_id: a.id, user_id: options.idUtilisateur })
            : await requete.delete().eq("annonce_id", a.id).eq("user_id", options.idUtilisateur);
        if (error && error.code !== "23505") {           // 23505 : déjà marqué depuis un autre appareil
            console.error("Annonces :", error);
            prevenir("Impossible d'enregistrer. Réessaie dans un instant.");
            return;
        }
        if (fait) options.faites.add(a.id); else options.faites.delete(a.id);
        prevenir(fait ? "Marqué comme fait, pour toi seulement." : "Remis dans ta liste.");
        options.apres();
    };

    const creerLigne = (a, options) => {
        const date = quand(a);
        const passee = estPassee(a);
        const fait = options.faites.has(a.id);
        const matiere = nomMatiere(a, options);

        const pave = el("time", !passee && ecart(date) <= 1 ? "date-annonce proche" : "date-annonce",
            el("b", "", String(date.getDate())), date.toLocaleDateString("fr-FR", { month: "short" }));
        pave.dateTime = a.echeance;

        const ouvrir = bouton("ouvrir-annonce",
            el("strong", "", a.titre),
            el("span", "", icone(TYPES[a.type].icone),
                `${TYPES[a.type].nom}${matiere ? `, ${matiere}` : ""}, ${heure(date)}${a.statut === "annule" ? " (annulé)" : ""}`));
        ouvrir.addEventListener("click", () => ouvrirFiche(a, options));

        const ligne = el("li", fait && !passee ? "annonce annonce-faite" : "annonce", pave, ouvrir);
        ligne.dataset.annonce = a.id;
        if (passee) return ligne;
        if (a.type === "td") {
            const cocher = bouton("annonce-fait", icone("fa-check"), fait ? "Fait" : "À faire");
            cocher.setAttribute("aria-pressed", String(fait));
            cocher.setAttribute("aria-label", `${fait ? "Fait" : "À faire"} : ${a.titre}`);
            cocher.addEventListener("click", async () => {
                cocher.disabled = true;
                await basculerFait(a, options);
                cocher.disabled = false;
                const nouveau = document.querySelector(`[data-annonce="${CSS.escape(a.id)}"] .annonce-fait`);
                if (nouveau) nouveau.focus({ preventScroll: true });
            });
            ligne.append(cocher);
        } else {
            ligne.append(el("span", "annonce-dans", dans(date)));
        }
        return ligne;
    };

    const creerListe = (annonces, options) => el("ul", "liste-annonces", ...annonces.map((a) => creerLigne(a, options)));

    // Suppression définitive : administrateur seulement (vérifié en base). Donne true si c'est fait.
    const supprimer = async (a) => {
        if (!confirm(`Supprimer définitivement « ${a.titre} » ?\nL'annonce disparaît pour toute la classe, même de l'historique. La classe n'est pas prévenue.`)) return false;
        const { data, error } = await supabaseClient.from("annonces_classe").delete().eq("id", a.id).select("id");
        if (error || !data.length) {                     // aucune ligne : droit refusé ou déjà supprimée
            console.error("Annonces :", error || "aucune annonce supprimée");
            prevenir("Suppression impossible pour le moment. Recharge la page, puis réessaie.");
            return false;
        }
        prevenir("Annonce supprimée.");
        return true;
    };

    // Fichier d'agenda (.ics) : s'ouvre dans l'agenda du téléphone ou de l'ordinateur
    const ajouterAgenda = (a, matiere) => {
        const utc = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
        const propre = (t) => String(t || "").replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
        const debut = quand(a);
        const fichier = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GL HUB//FR", "BEGIN:VEVENT",
            `UID:${a.id}@glhub.app`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(debut)}`, `DTEND:${utc(new Date(debut.getTime() + 36e5))}`,
            `SUMMARY:${propre(`${TYPES[a.type].nom} : ${a.titre}${matiere ? ` (${matiere})` : ""}`)}`,
            `LOCATION:${propre(a.lieu)}`, `DESCRIPTION:${propre(a.details)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
        const lien = el("a");
        lien.href = URL.createObjectURL(new Blob([fichier], { type: "text/calendar" }));
        lien.download = "gl-hub.ics";
        document.body.append(lien);
        lien.click();
        lien.remove();
        setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
    };

    const ouvrirFiche = (a, options) => {
        const date = quand(a);
        const matiere = nomMatiere(a, options);
        const ligneMatiere = a.matiere_id && options.matieres.get(a.matiere_id);
        const fenetre = el("dialog", "fiche-annonce");
        const fermer = bouton("bouton-fermer-fiche", icone("fa-xmark"));
        fermer.setAttribute("aria-label", "Fermer");
        fermer.addEventListener("click", () => fenetre.close());

        const titre = el("h2", "", a.titre);
        titre.id = "titreFiche";
        fenetre.setAttribute("aria-labelledby", titre.id);

        const infos = el("dl", "");
        const ajouter = (nom, valeur) => { if (valeur) infos.append(el("dt", "", nom), el("dd", "", valeur)); };
        ajouter(matiere ? "Matière" : "Pour", matiere || "Toute la classe");
        ajouter("Forme", TYPES[a.type].forme);
        ajouter("Lieu", a.lieu);
        const moment = (iso) => `${jour(new Date(iso))} à ${heure(new Date(iso))}`;
        ajouter("Publié", moment(a.cree_le));
        ajouter(a.statut === "annule" ? "Annulé" : "Modifié", a.modifie_le && moment(a.modifie_le));

        const actions = el("div", "actions-fiche");
        if (!estPassee(a)) {
            if (a.type === "td") {
                const cocher = bouton("bouton-gl", options.faites.has(a.id) ? "Remettre à faire" : "Marquer comme fait");
                cocher.addEventListener("click", async () => {
                    cocher.disabled = true;
                    await basculerFait(a, options);
                    fenetre.close();
                });
                actions.append(cocher);
            }
            const agenda = bouton("bouton-mini-l2", "Ajouter à mon agenda");
            agenda.addEventListener("click", () => ajouterAgenda(a, matiere));
            actions.append(agenda);
        }
        if (ligneMatiere) {
            const cours = el("a", "bouton-mini-l2", "Voir le cours");
            cours.href = options.adresse(ligneMatiere);
            actions.append(cours);
        }
        if (options.supprimee) {                         // donné par la page à l'administrateur seulement
            const retirer = bouton("bouton-mini-l2 bouton-supprimer-annonce", "Supprimer");
            retirer.addEventListener("click", async () => {
                retirer.disabled = true;
                const fait = await supprimer(a);
                retirer.disabled = false;
                if (!fait) return;
                fenetre.close();
                options.supprimee(a);
            });
            actions.append(retirer);
        }

        fenetre.append(
            el("div", "entete-fiche", el("span", "", icone(TYPES[a.type].icone), TYPES[a.type].nom), fermer), titre,
            el("p", "quand-fiche", el("b", "", a.statut === "annule" ? "Annulé" : dans(date)),
                `${a.type === "td" ? "À rendre " : ""}${jour(date, true)} à ${heure(date)}`),
            infos, ...(a.details ? [el("p", "details-fiche", a.details)] : []), actions);
        fenetre.addEventListener("click", (e) => { if (e.target === fenetre) fenetre.close(); });
        fenetre.addEventListener("close", () => fenetre.remove());
        document.body.append(fenetre);
        fenetre.showModal();
    };

    return Object.freeze({
        TYPES, charger, aVenir, passees, estPassee, quand, dans, ecart, heure, jour,
        creerListe, ouvrirFiche, supprimer, intitule, nomMatiere, simplifier, el, icone, bouton, prevenir
    });
})();

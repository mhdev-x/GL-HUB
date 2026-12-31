// ========================================================
// ASSISTANT IA - GL HUB
//
// Bouton flottant + fenêtre de questions, sur les pages dont le <body> porte :
//  - data-matiere="algo" : une seule matière (page de cours) ;
//  - data-assistant="classe" : espace de classe, l'étudiant choisit la matière dans la liste
//    envoyée par le serveur (vide s'il n'est pas membre de la classe).
// Rien ne s'affiche tant que le serveur (Edge Function « assistant ») ne répond pas que
// l'assistant est disponible pour cet utilisateur. Les limites et le budget sont contrôlés
// côté serveur ; ici on ne fait qu'afficher.
// La conversation reste dans la page : elle disparaît quand on la quitte.
// ========================================================
document.addEventListener("DOMContentLoaded", () => {

    let matiere = document.body.dataset.matiere || "";
    let classe = document.body.dataset.assistant === "classe" && window.GLClasse ? window.GLClasse.slug : undefined;
    if (!(matiere || classe) || typeof supabaseClient === "undefined" || !window.HTMLDialogElement) return;

    const MAX_QUESTION = 500;
    let utilisateur = null;
    let historique = [];
    let enCours = false;
    let ui = null;

    // ---------- Construction (jamais d'innerHTML avec du texte reçu) ----------
    let el = (balise, classe, ...contenu) => {
        let element = document.createElement(balise);
        if (classe) element.className = classe;
        element.append(...contenu);
        return element;
    };

    let icone = (classes) => {
        let i = el("i", classes);
        i.setAttribute("aria-hidden", "true");
        return i;
    };

    // Même écriture que dans la page (matieres.js), sinon le nom tel quel
    let nomAffiche = (nom) => window.GLMatieres ? window.GLMatieres.nom(nom) : nom;

    // ---------- Appel du serveur ----------
    let appeler = async (corps) => {
        let { data } = await supabaseClient.auth.getSession();
        if (!data.session) return { statut: 401, corps: { error: "Connecte-toi pour utiliser l'assistant." } };
        let reponse = await fetch(`${SUPABASE_URL}/functions/v1/assistant`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${data.session.access_token}`,
                "apikey": SUPABASE_ANON_KEY,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ classe, matiere: matiere || undefined, ...corps }),
            signal: AbortSignal.timeout(corps.cles ? 110000 : 60000)      // plusieurs IA peuvent être essayées
        });
        return { statut: reponse.status, corps: await reponse.json() };
    };

    // ---------- Messages ----------
    // Le texte entre lignes ``` devient un bloc de code, le reste des paragraphes.
    let mettreEnForme = (texte) => texte.split(/^[ \t]*```.*$/m).flatMap((morceau, i) => {
        if (i % 2) return [el("pre", "", el("code", "", morceau.replace(/^\n|\n$/g, "")))];
        return morceau.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => el("p", "", p));
    });

    let ajouterMessage = (classe, ...contenu) => {
        let message = el("div", `assistant-message ${classe}`, ...contenu);
        ui.fil.append(message);
        message.scrollIntoView({ block: "nearest" });
        return message;
    };

    // Exemple de question affiché dans le champ vide, selon la page de cours
    const EXEMPLES = {
        algo: "Ex. : quelle différence entre une fonction et une procédure ?",
        langageC: "Ex. : à quoi sert le & dans scanf ?",
        technologieWeb: "Ex. : quelle différence entre margin et padding ?",
        systemedExploitation: "Ex. : comment créer un utilisateur local ?",
        basedeDonnees: "Ex. : quelle différence entre une entité et une association ?"
    };
    let restantesCommunes;
    let afficherRestantes = (nombre) => {
        if (typeof nombre !== "number") return;
        restantesCommunes = nombre;
        if (window.GLClesIA && window.GLClesIA.pourServeur(utilisateur).length) {      // ses clés d'abord : les questions communes sont la réserve
            ui.restantes.textContent = `Avec tes clés, et ${nombre} question${nombre > 1 ? "s" : ""} en réserve`;
            return;
        }
        ui.restantes.textContent = nombre > 1 ? `${nombre} questions restantes aujourd'hui`
            : nombre === 1 ? "1 question restante aujourd'hui" : "Plus de question aujourd'hui";
    };

    // Clés personnelles : ce qui n'a pas marché avant la réponse
    let RAISONS = { epuisee: "limite atteinte", refusee: "clé refusée, vérifie-la dans ton profil", panne: "ne répond pas" };
    let texteAvis = (avis) => (avis || []).map((a) => `${a.nom} : ${RAISONS[a.raison]}.`).join(" ");

    let afficherNote = () => {
        let ias = window.GLClesIA ? window.GLClesIA.pourServeur(utilisateur).map((c) => window.GLClesIA.IA.find((ia) => ia.id === c.ia).nom) : [];
        let lien = el("a", "", ias.length ? "Gérer mes clés" : "Poser plus de questions avec ma clé");
        lien.href = "profil.html#cles-ia";
        let trajet = ias.length ? `Ta question est envoyée à ${ias.join(", puis ")} avec ta clé, puis à Cloudflare si besoin` : "Ta question est envoyée à Cloudflare, qui fait tourner l'IA";
        ui.note.replaceChildren(`L'IA peut se tromper : vérifie dans le cours. ${trajet} ; n'écris rien de personnel. `, lien);
    };

    let envoyer = async () => {
        let question = ui.champ.value.trim();
        if (enCours || !question) return;
        if (!matiere) { ui.choix.reportValidity(); return; }

        let pour = utilisateur;
        enCours = true;
        ui.envoyer.disabled = true;
        if (ui.choix) ui.choix.disabled = true;      // la réponse doit rester sous sa matière
        ui.accueil.hidden = true;
        ui.champ.value = "";
        ajouterMessage("assistant-question", question);
        let attente = ajouterMessage("assistant-reponse assistant-attente", icone("fa-solid fa-spinner fa-spin"), " Je cherche dans le cours…");

        let resultat;
        try {
            let cles = window.GLClesIA ? window.GLClesIA.pourServeur(utilisateur) : [];
            resultat = await appeler({ action: "question", question, historique, ...(cles.length && { cles }) });
        } catch (e) {
            console.error("assistant :", e);
            resultat = { statut: 0, corps: { error: "Impossible de joindre l'assistant. Vérifie ta connexion, puis réessaie." } };
        }

        enCours = false;
        if (pour !== utilisateur || !ui) return;      // déconnexion ou changement de compte entre-temps
        ui.envoyer.disabled = false;
        if (ui.choix) ui.choix.disabled = false;
        attente.remove();

        let { statut, corps } = resultat;
        if (statut !== 200) {
            ajouterMessage("assistant-erreur", [(corps && corps.error) || "Une erreur est survenue. Réessaie dans un instant.", texteAvis(corps && corps.avis)].filter(Boolean).join(" "));
            if (corps && corps.code === "quota") afficherRestantes(0);
            if (!ui.champ.value) ui.champ.value = question;      // rien n'est perdu
            return;
        }

        let message = ajouterMessage("assistant-reponse", ...mettreEnForme(corps.reponse));
        if (corps.sources.length) {
            message.append(el("ul", "assistant-sources", ...corps.sources.map((s) => el("li", "", `[${s.numero}] ${s.titre}, page ${s.page}`))));
        }
        let origine = [texteAvis(corps.avis), corps.ia ? `Réponse de ${corps.ia}, avec ta clé.` : corps.avis && "Réponse de l'assistant commun."].filter(Boolean).join(" ");
        if (origine) message.append(el("p", "assistant-origine", origine));
        message.scrollIntoView({ block: "start" });      // on lit une réponse depuis son début
        if (!corps.politesse) historique = [...historique, { question, reponse: corps.reponse }].slice(-2);
        afficherRestantes(corps.restantes);
    };

    // ---------- Choix de la matière (espaces de classe) ----------
    let choisirMatiere = (slug, nom) => {
        if (slug === matiere) return;
        matiere = slug;
        historique = [];      // une question de Python ne doit pas influencer une réponse d'UML
        if (ui.fil.querySelector(".assistant-message")) ajouterMessage("assistant-separation", `Matière : ${nom}`);
    };

    let construireChoix = (matieres) => {
        let choix = el("select", "", new Option("Choisis une matière", ""), ...matieres.map((m) => new Option(nomAffiche(m.nom), m.slug)));
        choix.id = "matiereAssistant";
        choix.required = true;
        choix.options[0].disabled = true;
        let etiquette = el("label", "", "Matière");
        etiquette.htmlFor = choix.id;
        choix.addEventListener("change", () => {
            choisirMatiere(choix.value, choix.selectedOptions[0].text);
            ui.champ.focus();
        });
        return { choix, bloc: el("div", "assistant-matiere", etiquette, choix) };
    };

    // ---------- Fenêtre ----------
    // matieres : liste reçue du serveur dans un espace de classe, sinon undefined
    let construire = (matieres) => {
        let ouvrir = el("button", "assistant-ouvrir", icone("fa-solid fa-robot"));
        ouvrir.type = "button";
        ouvrir.title = "Poser une question";
        ouvrir.setAttribute("aria-label", "Poser une question");

        let fermer = el("button", "assistant-fermer", icone("fa-solid fa-xmark"));
        fermer.type = "button";
        fermer.setAttribute("aria-label", "Fermer l'assistant");

        let titre = el("h2", "", "Assistant de cours");
        titre.id = "titreAssistant";

        let champ = el("textarea");
        champ.id = "questionAssistant";
        champ.rows = 2;
        champ.maxLength = MAX_QUESTION;
        champ.placeholder = matieres && matieres.length > 1 ? "Ex. : explique-moi la partie du cours sur…" : EXEMPLES[matiere] || EXEMPLES.algo;

        let etiquette = el("label", "", "Ta question");
        etiquette.htmlFor = champ.id;

        let boutonEnvoyer = el("button", "assistant-envoyer", icone("fa-solid fa-paper-plane"), " Envoyer");
        boutonEnvoyer.type = "submit";

        let restantes = el("span", "assistant-restantes");
        let formulaire = el("form", "assistant-formulaire", etiquette, champ, el("div", "assistant-actions", restantes, boutonEnvoyer));

        let liste = matieres && matieres.length > 1 ? construireChoix(matieres) : null;
        if (matieres && !liste) matiere = matieres[0].slug;
        let sujet = liste ? "Choisis une matière, puis pose une question sur son cours ou ses TD."
            : matieres ? `Pose une question sur le cours ou les TD de la matière ${nomAffiche(matieres[0].nom)}, la seule disponible ici pour l'instant.`
            : "Pose une question sur le cours ou les TD de cette matière.";
        let accueil = el("p", "assistant-accueil", `${sujet} L'assistant répond à partir des documents de GL HUB et indique les pages utilisées.`);
        let fil = el("div", "assistant-fil", accueil);
        fil.setAttribute("role", "log");
        fil.tabIndex = 0;
        fil.setAttribute("aria-label", "Conversation");

        let note = el("p", "assistant-note");

        let fenetre = el("dialog", "assistant-fenetre", el("div", "assistant-entete", titre, fermer), ...(liste ? [liste.bloc] : []), fil, formulaire, note);
        fenetre.setAttribute("aria-labelledby", titre.id);

        ouvrir.addEventListener("click", () => { afficherNote(); afficherRestantes(restantesCommunes); fenetre.showModal(); (liste && !matiere ? liste.choix : champ).focus(); });
        fermer.addEventListener("click", () => fenetre.close());
        fenetre.addEventListener("click", (e) => { if (e.target === fenetre) fenetre.close(); });
        formulaire.addEventListener("submit", (e) => { e.preventDefault(); envoyer(); });
        champ.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); envoyer(); }
        });

        document.body.append(ouvrir, fenetre);
        ui = { note, ouvrir, fenetre, fil, accueil, champ, restantes, envoyer: boutonEnvoyer, choix: liste && liste.choix };
    };

    // Pour les autres scripts de la page : window.GLAssistant existe quand l'assistant est disponible.
    let publier = (matieres) => {
        window.GLAssistant = matieres && {
            connait: (slug) => matieres.some((m) => m.slug === slug),
            ouvrir: (slug) => {
                let m = matieres.find((x) => x.slug === slug);
                if (m && ui.choix && !enCours) { ui.choix.value = slug; choisirMatiere(slug, nomAffiche(m.nom)); }
                ui.ouvrir.click();
            },
            // Question écrite sur l'accueil : envoyée tout de suite si la matière est connue, sinon à compléter
            demander: (slug, question) => {
                window.GLAssistant.ouvrir(slug);
                ui.champ.value = question.slice(0, MAX_QUESTION);
                if (matiere && window.GLAssistant.connait(slug)) envoyer();
            }
        };
        document.dispatchEvent(new CustomEvent("assistant-change"));
    };

    let retirer = () => {
        if (ui) { ui.ouvrir.remove(); ui.fenetre.remove(); publier(null); }
        ui = null;
        historique = [];
        if (classe) matiere = "";
    };

    // Le client Supabase ne doit pas être rappelé depuis l'intérieur de cet écouteur : d'où le setTimeout.
    supabaseClient.auth.onAuthStateChange((_evenement, session) => {
        let id = session ? session.user.id : null;
        if (id === utilisateur) return;
        utilisateur = id;
        retirer();
        if (!id) return;
        setTimeout(async () => {
            try {
                let { statut, corps } = await appeler({ action: "etat" });
                if (statut !== 200 || !corps.disponible || utilisateur !== id || ui) return;
                if (classe && !(corps.matieres && corps.matieres.length)) return;      // serveur pas encore à jour
                construire(classe ? corps.matieres : undefined);
                afficherRestantes(corps.restantes);
                publier(corps.matieres || []);
            } catch (_) { /* assistant pas en service : la page reste comme avant */ }
        });
    });
});

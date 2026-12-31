// ========================================================
// ASSISTANT IA - GL HUB
//
// Bouton flottant + fenêtre de questions, sur les pages dont le <body> porte data-matiere.
// Rien ne s'affiche tant que le serveur (Edge Function « assistant ») ne répond pas que
// l'assistant est disponible pour cet utilisateur. Les limites et le budget sont contrôlés
// côté serveur ; ici on ne fait qu'afficher.
// La conversation reste dans la page : elle disparaît quand on la quitte.
// ========================================================
document.addEventListener("DOMContentLoaded", () => {

    let matiere = document.body.dataset.matiere;
    if (!matiere || typeof supabaseClient === "undefined" || !window.HTMLDialogElement) return;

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
            body: JSON.stringify({ matiere, ...corps }),
            signal: AbortSignal.timeout(60000)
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

    let afficherRestantes = (nombre) => {
        if (typeof nombre !== "number") return;
        ui.restantes.textContent = nombre > 1 ? `${nombre} questions restantes aujourd'hui`
            : nombre === 1 ? "1 question restante aujourd'hui" : "Plus de question aujourd'hui";
    };

    let envoyer = async () => {
        let question = ui.champ.value.trim();
        if (enCours || !question) return;

        let pour = utilisateur;
        enCours = true;
        ui.envoyer.disabled = true;
        ui.accueil.hidden = true;
        ui.champ.value = "";
        ajouterMessage("assistant-question", question);
        let attente = ajouterMessage("assistant-reponse assistant-attente", icone("fa-solid fa-spinner fa-spin"), " Je cherche dans le cours…");

        let resultat;
        try {
            resultat = await appeler({ action: "question", question, historique });
        } catch (e) {
            console.error("assistant :", e);
            resultat = { statut: 0, corps: { error: "Impossible de joindre l'assistant. Vérifie ta connexion, puis réessaie." } };
        }

        enCours = false;
        if (pour !== utilisateur || !ui) return;      // déconnexion ou changement de compte entre-temps
        ui.envoyer.disabled = false;
        attente.remove();

        let { statut, corps } = resultat;
        if (statut !== 200) {
            ajouterMessage("assistant-erreur", (corps && corps.error) || "Une erreur est survenue. Réessaie dans un instant.");
            if (corps && corps.code === "quota") afficherRestantes(0);
            if (!ui.champ.value) ui.champ.value = question;      // rien n'est perdu
            return;
        }

        let message = ajouterMessage("assistant-reponse", ...mettreEnForme(corps.reponse));
        if (corps.sources.length) {
            message.append(el("ul", "assistant-sources", ...corps.sources.map((s) => el("li", "", `[${s.numero}] ${s.titre}, page ${s.page}`))));
        }
        message.scrollIntoView({ block: "start" });      // on lit une réponse depuis son début
        historique = [...historique, { question, reponse: corps.reponse }].slice(-2);
        afficherRestantes(corps.restantes);
    };

    // ---------- Fenêtre ----------
    let construire = () => {
        let ouvrir = el("button", "assistant-ouvrir", icone("fa-solid fa-comments"), el("span", "", "Poser une question"));
        ouvrir.type = "button";

        let fermer = el("button", "assistant-fermer", icone("fa-solid fa-xmark"));
        fermer.type = "button";
        fermer.setAttribute("aria-label", "Fermer l'assistant");

        let titre = el("h2", "", "Assistant de cours");
        titre.id = "titreAssistant";

        let champ = el("textarea");
        champ.id = "questionAssistant";
        champ.rows = 2;
        champ.maxLength = MAX_QUESTION;
        champ.placeholder = "Ex. : quelle différence entre une fonction et une procédure ?";

        let etiquette = el("label", "", "Ta question");
        etiquette.htmlFor = champ.id;

        let boutonEnvoyer = el("button", "assistant-envoyer", icone("fa-solid fa-paper-plane"), " Envoyer");
        boutonEnvoyer.type = "submit";

        let restantes = el("span", "assistant-restantes");
        let formulaire = el("form", "assistant-formulaire", etiquette, champ, el("div", "assistant-actions", restantes, boutonEnvoyer));

        let accueil = el("p", "assistant-accueil", "Pose une question sur le cours ou les TD de cette matière. L'assistant répond à partir des documents de GL HUB et indique les pages utilisées.");
        let fil = el("div", "assistant-fil", accueil);
        fil.setAttribute("role", "log");
        fil.tabIndex = 0;
        fil.setAttribute("aria-label", "Conversation");

        let note = el("p", "assistant-note", "L'IA peut se tromper : vérifie dans le cours. Ta question est envoyée à Cloudflare, qui fait tourner l'IA ; n'écris rien de personnel.");

        let fenetre = el("dialog", "assistant-fenetre", el("div", "assistant-entete", titre, fermer), fil, formulaire, note);
        fenetre.setAttribute("aria-labelledby", titre.id);

        ouvrir.addEventListener("click", () => { fenetre.showModal(); champ.focus(); });
        fermer.addEventListener("click", () => fenetre.close());
        fenetre.addEventListener("click", (e) => { if (e.target === fenetre) fenetre.close(); });
        formulaire.addEventListener("submit", (e) => { e.preventDefault(); envoyer(); });
        champ.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); envoyer(); }
        });

        document.body.append(ouvrir, fenetre);
        ui = { ouvrir, fenetre, fil, accueil, champ, restantes, envoyer: boutonEnvoyer };
    };

    let retirer = () => {
        if (ui) { ui.ouvrir.remove(); ui.fenetre.remove(); }
        ui = null;
        historique = [];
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
                construire();
                afficherRestantes(corps.restantes);
            } catch (_) { /* assistant pas en service : la page reste comme avant */ }
        });
    });
});

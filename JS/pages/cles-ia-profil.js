// ========================================================
// PROFIL — « Mes clés d'IA » (facultatif)
// Une clé est essayée par le serveur avant d'être gardée dans ce navigateur (cles-ia.js).
// ========================================================
document.addEventListener("DOMContentLoaded", async () => {

    const bloc = document.querySelector("#blocClesIA");
    const liste = document.querySelector("#listeClesIA");
    const { data } = await supabaseClient.auth.getSession();
    if (!data.session) return;
    const utilisateur = data.session.user.id;

    const el = (balise, classe, ...contenu) => {
        const element = document.createElement(balise);
        if (classe) element.className = classe;
        element.append(...contenu);
        return element;
    };

    const tester = async (cle) => {
        const { data: d } = await supabaseClient.auth.getSession();
        if (!d.session) throw new Error("session terminée");
        const reponse = await fetch(`${SUPABASE_URL}/functions/v1/assistant`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${d.session.access_token}`, "apikey": SUPABASE_ANON_KEY, "Content-Type": "application/json" },
            body: JSON.stringify({ action: "tester", cles: [cle] }),
            signal: AbortSignal.timeout(40000)
        });
        const corps = await reponse.json();
        if (!reponse.ok) return { erreur: corps.error };
        return corps;
    };

    const creerChamp = (nom, exemple, secret) => {
        const champ = el("input");
        champ.type = secret ? "password" : "text";
        champ.placeholder = exemple;
        champ.autocomplete = secret ? "new-password" : "off";
        champ.spellcheck = false;
        champ.required = true;
        return { champ, etiquette: el("label", "", el("span", "", nom), champ) };
    };

    const creerLigne = (ia) => {
        const etat = el("span", "etat-cle");
        const afficherEtat = () => {
            const ajoutee = Boolean(window.GLClesIA.lire(utilisateur)[ia.id]);
            etat.textContent = ajoutee ? "Clé ajoutée" : ia.offre;
            etat.classList.toggle("cle-ajoutee", ajoutee);
            retirer.hidden = !ajoutee;
            envoyer.textContent = ajoutee ? "Remplacer la clé" : "Vérifier et ajouter";
        };

        const lien = el("a", "", `Ouvre la page des clés ${ia.nom}`);
        lien.href = ia.lien;
        lien.target = "_blank";
        lien.rel = "noopener noreferrer";
        const compte = ia.compte ? creerChamp("Identifiant de compte (32 caractères)", "Account ID", false) : null;
        const cle = creerChamp(`Clé ${ia.nom}`, ia.exemple, true);
        const message = el("p", "message-cle");
        message.setAttribute("role", "status");
        const envoyer = el("button", "bouton-gl");
        envoyer.type = "submit";
        const retirer = el("button", "bouton-mini-l2", "Supprimer ma clé");
        retirer.type = "button";

        const guide = el("ol", "guide-cle",
            el("li", "", lien, ", puis connecte-toi ou crée un compte."),
            ...[...ia.etapes, `Reviens ici, colle ${ia.compte ? "l'identifiant et la clé" : "la clé"} ci-dessous, puis appuie sur « Vérifier et ajouter ».`]
                .map((etape) => el("li", "", etape.replace(/« /g, "«\u00a0").replace(/ ([»:;$])/g, "\u00a0$1"))));      // pas de guillemet seul en fin de ligne

        const formulaire = el("form", "", el("p", "", ia.texte), guide, ...(compte ? [compte.etiquette] : []), cle.etiquette, message,
            el("div", "boutons-cle", envoyer, retirer));

        formulaire.addEventListener("submit", async (e) => {
            e.preventDefault();
            const nouvelle = { cle: cle.champ.value.trim(), ...(compte && { compte: compte.champ.value.trim() }) };
            envoyer.disabled = true;
            message.textContent = "Vérification de la clé…";
            try {
                const r = await tester({ ia: ia.id, ...nouvelle });
                if (!r.ok && r.raison !== "epuisee") {
                    message.textContent = r.erreur || (r.raison === "refusee"
                        ? `${ia.nom} refuse cette clé. Vérifie que tu l'as copiée en entier.`
                        : `${ia.nom} ne répond pas pour le moment. La clé n'a pas été ajoutée : réessaie plus tard.`);
                    return;
                }
                if (!window.GLClesIA.ecrire(utilisateur, { ...window.GLClesIA.lire(utilisateur), [ia.id]: nouvelle })) {
                    message.textContent = "Ton navigateur refuse d'enregistrer la clé. Quitte la navigation privée, puis réessaie.";
                    return;
                }
                cle.champ.value = "";
                message.textContent = r.ok ? "La clé marche. Elle servira dès ta prochaine question."
                    : "Clé ajoutée, mais sa limite est atteinte ou son compte est vide. Une autre IA répondra en attendant.";
                afficherEtat();
            } catch (erreur) {
                console.error("Clé d'IA :", erreur && erreur.name);
                message.textContent = "Impossible de vérifier la clé. Vérifie ta connexion, puis réessaie.";
            } finally {
                envoyer.disabled = false;
            }
        });
        retirer.addEventListener("click", () => {
            const cles = { ...window.GLClesIA.lire(utilisateur) };
            delete cles[ia.id];
            window.GLClesIA.ecrire(utilisateur, cles);
            message.textContent = "Clé supprimée de ce navigateur.";
            afficherEtat();
            cle.champ.focus();
        });

        afficherEtat();
        return el("details", "ligne-cle", el("summary", "", el("strong", "", ia.nom), etat), formulaire);
    };

    liste.append(...window.GLClesIA.IA.map(creerLigne));
    bloc.hidden = false;
    if (location.hash === "#cles-ia") bloc.scrollIntoView();
});

// =====================================================================
// GL HUB : messagerie avec l'administrateur (côté utilisateur, page profil)
// À charger APRÈS profil.js dans profil.html.
// =====================================================================
document.addEventListener("DOMContentLoaded", async () => {

    let bloc = document.querySelector("#blocMessagerie");
    if (!bloc) return;

    let { data: sessionData } = await supabaseClient.auth.getSession();
    let utilisateur = sessionData.session ? sessionData.session.user : null;
    if (!utilisateur) return;

    // Un administrateur n'a pas besoin de ce bloc (c'est lui qui répond)
    let { data: admin } = await supabaseClient
        .from("admins")
        .select("user_id")
        .eq("user_id", utilisateur.id)
        .maybeSingle();
    if (admin) {
        bloc.hidden = true;
        return;
    }

    let zoneMessages = document.querySelector("#zoneMessages");
    let champMessage = document.querySelector("#champMessage");
    let boutonEnvoyer = document.querySelector("#boutonEnvoyerMessage");
    let erreurMessage = document.querySelector("#erreurMessage");

    let conversationId = null;          // pas encore de conversation tant qu'on n'a rien écrit
    let idsAffiches = new Set();        // évite d'afficher deux fois le même message

    // ---------- Petits outils ----------
    let formaterHeure = (dateIso) => {
        let date = new Date(dateIso);
        let aujourdhui = new Date();
        let memeJour = date.toDateString() === aujourdhui.toDateString();
        let heure = date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
        if (memeJour) return heure;
        return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) + " " + heure;
    };

    let afficherVide = () => {
        zoneMessages.replaceChildren();
        let vide = document.createElement("p");
        vide.className = "messagerie-vide";
        vide.textContent = "Aucun message pour le moment. Écris à l'administrateur si tu rencontres une difficulté.";
        zoneMessages.appendChild(vide);
    };

    let descendreEnBas = () => {
        zoneMessages.scrollTop = zoneMessages.scrollHeight;
    };

    // ---------- Afficher un message sous forme de bulle ----------
    let afficherMessage = (message) => {
        if (idsAffiches.has(message.id)) return;
        idsAffiches.add(message.id);

        // On retire le texte "Aucun message" dès qu'un premier message arrive
        let vide = zoneMessages.querySelector(".messagerie-vide");
        if (vide) vide.remove();

        let bulle = document.createElement("div");
        let envoyeParMoi = message.auteur_role === "utilisateur";
        bulle.className = "bulle " + (envoyeParMoi ? "bulle-moi" : "bulle-autre");

        if (!envoyeParMoi) {
            let auteur = document.createElement("span");
            auteur.className = "bulle-auteur";
            auteur.textContent = "Administrateur";
            bulle.appendChild(auteur);
        }

        // textContent (jamais innerHTML) : un message ne peut pas injecter de code
        let texte = document.createElement("span");
        texte.textContent = message.contenu;

        let heure = document.createElement("span");
        heure.className = "bulle-heure";
        heure.textContent = formaterHeure(message.cree_le);

        bulle.append(texte, heure);
        zoneMessages.appendChild(bulle);
        descendreEnBas();
    };

    let marquerLus = async () => {
        if (!conversationId || document.visibilityState !== "visible") return;
        await supabaseClient.rpc("marquer_messages_support_lus", { p_conversation_id: conversationId });
        // Prévient la pastille de la barre de navigation (auth.js) de se remettre à jour
        window.dispatchEvent(new Event("support-non-lus-change"));
    };

    // ---------- Charger la conversation existante ----------
    let charger = async () => {
        let { data: conversation } = await supabaseClient
            .from("conversations_support")
            .select("id")
            .eq("user_id", utilisateur.id)
            .maybeSingle();

        if (!conversation) {
            afficherVide();
            return;
        }

        conversationId = conversation.id;

        let { data: messages, error } = await supabaseClient
            .from("messages_support")
            .select("id, auteur_role, contenu, cree_le")
            .eq("conversation_id", conversationId)
            .order("cree_le", { ascending: true })
            .limit(200);

        if (error) {
            erreurMessage.textContent = "Impossible de charger les messages pour le moment.";
            return;
        }

        zoneMessages.replaceChildren();
        if (!messages || messages.length === 0) {
            afficherVide();
        } else {
            messages.forEach(afficherMessage);
        }
        marquerLus();
    };

    // ---------- Envoyer un message ----------
    let envoyer = async () => {
        let contenu = champMessage.value.trim();
        erreurMessage.textContent = "";
        if (contenu.length === 0) return;
        if (contenu.length > 2000) {
            erreurMessage.textContent = "Ton message est trop long (2000 caractères maximum).";
            return;
        }

        boutonEnvoyer.disabled = true;

        // Première fois : on crée la conversation
        if (!conversationId) {
            let { data: idConversation, error: erreurOuverture } = await supabaseClient
                .rpc("ouvrir_conversation_support");
            if (erreurOuverture || !idConversation) {
                erreurMessage.textContent = "Envoi impossible pour le moment. Réessaie plus tard.";
                boutonEnvoyer.disabled = false;
                return;
            }
            conversationId = idConversation;
        }

        let { data: message, error } = await supabaseClient
            .from("messages_support")
            .insert({ conversation_id: conversationId, contenu: contenu })
            .select("id, auteur_role, contenu, cree_le")
            .single();

        boutonEnvoyer.disabled = false;

        if (error) {
            erreurMessage.textContent = error.message && error.message.includes("Trop de messages")
                ? "Tu envoies trop de messages à la suite. Patiente un instant."
                : "Ton message n'a pas pu être envoyé. Réessaie.";
            return;
        }

        champMessage.value = "";
        afficherMessage(message);
        champMessage.focus();
    };

    boutonEnvoyer.addEventListener("click", envoyer);

    // Entrée = envoyer ; Maj + Entrée = nouvelle ligne
    champMessage.addEventListener("keydown", (evenement) => {
        if (evenement.key === "Enter" && !evenement.shiftKey) {
            evenement.preventDefault();
            envoyer();
        }
    });

    // ---------- Temps réel : la réponse de l'admin apparaît toute seule ----------
    // Grâce à la sécurité (RLS), on ne reçoit QUE les messages de notre propre conversation.
    supabaseClient
        .channel("messagerie-profil-" + utilisateur.id)
        .on("postgres_changes",
            { event: "INSERT", schema: "public", table: "messages_support" },
            (charge) => {
                let message = charge.new;
                if (!conversationId) conversationId = message.conversation_id;
                if (message.conversation_id !== conversationId) return;
                afficherMessage(message);
                if (message.auteur_role === "admin") marquerLus();
            })
        .subscribe();

    // Si l'utilisateur revient sur l'onglet, on marque les messages comme lus
    document.addEventListener("visibilitychange", marquerLus);

    await charger();

    // Arrivée depuis la notification (profil.html#messagerie) : on descend sur le bloc
    if (window.location.hash === "#messagerie") {
        bloc.scrollIntoView({ behavior: "smooth", block: "start" });
    }
});

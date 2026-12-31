// =====================================================================
// GL HUB : page admin « Messages »
// - liste des conversations (la plus récente en premier)
// - discussion en temps réel avec un étudiant
// - ouverture directe d'un étudiant avec  admin-messages.html?etudiant=<user_id>
// =====================================================================
document.addEventListener("DOMContentLoaded", async () => {

    let messagerieAdmin = document.querySelector("#messagerieAdmin");
    let listeConversations = document.querySelector("#listeConversations");
    let aucuneSelection = document.querySelector("#aucuneSelection");
    let discussionActive = document.querySelector("#discussionActive");
    let nomInterlocuteur = document.querySelector("#nomInterlocuteur");
    let emailInterlocuteur = document.querySelector("#emailInterlocuteur");
    let filAdmin = document.querySelector("#filAdmin");
    let erreurAdminMessage = document.querySelector("#erreurAdminMessage");
    let champReponse = document.querySelector("#champReponse");
    let boutonEnvoyerReponse = document.querySelector("#boutonEnvoyerReponse");
    let boutonRetourListe = document.querySelector("#boutonRetourListe");
    let badgeMessagesAdmin = document.querySelector("#badgeMessagesAdmin");
    let boutonDeconnexionAdmin = document.querySelector("#boutonDeconnexionAdmin");

    boutonDeconnexionAdmin.addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    });

    // La conversation actuellement ouverte
    // (conversationId reste null tant qu'on n'a pas envoyé le premier message)
    let active = { conversationId: null, userId: null, nom: "", email: "" };
    let conversations = [];
    let idsAffiches = new Set();

    // ---------- Petits outils ----------
    let formaterHeure = (dateIso) => {
        let date = new Date(dateIso);
        let memeJour = date.toDateString() === new Date().toDateString();
        let heure = date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
        if (memeJour) return heure;
        return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) + " " + heure;
    };

    let mettreAJourBadge = (total) => {
        if (total > 0) {
            badgeMessagesAdmin.textContent = total > 99 ? "99+" : String(total);
            badgeMessagesAdmin.hidden = false;
        } else {
            badgeMessagesAdmin.hidden = true;
        }
    };

    // ---------- Afficher un message dans la discussion ----------
    let afficherMessage = (message) => {
        if (idsAffiches.has(message.id)) return;
        idsAffiches.add(message.id);

        let vide = filAdmin.querySelector(".messagerie-vide");
        if (vide) vide.remove();

        let bulle = document.createElement("div");
        let envoyeParMoi = message.auteur_role === "admin";
        bulle.className = "bulle " + (envoyeParMoi ? "bulle-moi" : "bulle-autre");

        let texte = document.createElement("span");
        texte.textContent = message.contenu;   // textContent : pas d'injection de code

        let heure = document.createElement("span");
        heure.className = "bulle-heure";
        heure.textContent = formaterHeure(message.cree_le);

        bulle.append(texte, heure);
        filAdmin.appendChild(bulle);
        filAdmin.scrollTop = filAdmin.scrollHeight;
    };

    let afficherDiscussionVide = () => {
        filAdmin.replaceChildren();
        let vide = document.createElement("p");
        vide.className = "messagerie-vide";
        vide.textContent = "Aucun message pour l'instant. Écris le premier pour démarrer la conversation.";
        filAdmin.appendChild(vide);
    };

    let marquerLus = async () => {
        if (!active.conversationId || document.visibilityState !== "visible") return;
        await supabaseClient.rpc("marquer_messages_support_lus", { p_conversation_id: active.conversationId });
        chargerListe();
        window.dispatchEvent(new Event("support-non-lus-change"));
    };

    // ---------- Liste des conversations (colonne de gauche) ----------
    let dessinerListe = () => {
        listeConversations.replaceChildren();

        if (conversations.length === 0) {
            let vide = document.createElement("p");
            vide.className = "message-chargement";
            vide.style.padding = "14px";
            vide.textContent = "Aucune conversation pour le moment.";
            listeConversations.appendChild(vide);
            return;
        }

        conversations.forEach(conv => {
            let bouton = document.createElement("button");
            bouton.type = "button";
            bouton.className = "conversation-item";
            if (conv.non_lus > 0) bouton.classList.add("non-lu");
            if (conv.conversation_id === active.conversationId) bouton.classList.add("active");

            let ligne = document.createElement("div");
            ligne.className = "conversation-ligne";

            let nom = document.createElement("strong");
            nom.textContent = conv.nom;

            let droite = document.createElement("span");
            droite.className = "conversation-heure";
            droite.textContent = formaterHeure(conv.dernier_message_le);
            if (conv.non_lus > 0) {
                let badge = document.createElement("span");
                badge.className = "badge-messages";
                badge.textContent = conv.non_lus;
                droite.appendChild(badge);
            }

            ligne.append(nom, droite);

            let extrait = document.createElement("div");
            extrait.className = "conversation-extrait";
            extrait.textContent = (conv.dernier_auteur_role === "admin" ? "Toi : " : "") + conv.dernier_message;

            bouton.append(ligne, extrait);
            bouton.addEventListener("click", () => ouvrirConversation({
                conversationId: conv.conversation_id,
                userId: conv.user_id,
                nom: conv.nom,
                email: conv.email || ""
            }));

            listeConversations.appendChild(bouton);
        });
    };

    let chargerListe = async () => {
        let { data, error } = await supabaseClient.rpc("conversations_support_admin");
        if (error) {
            listeConversations.textContent = "Erreur de chargement : " + error.message;
            return;
        }
        conversations = data || [];
        mettreAJourBadge(conversations.reduce((somme, c) => somme + Number(c.non_lus), 0));
        dessinerListe();
    };

    // ---------- Ouvrir une discussion (colonne de droite) ----------
    let ouvrirConversation = async (cible) => {
        active = {
            conversationId: cible.conversationId,
            userId: cible.userId,
            nom: cible.nom,
            email: cible.email
        };
        idsAffiches = new Set();
        erreurAdminMessage.textContent = "";

        aucuneSelection.style.display = "none";
        discussionActive.style.display = "flex";
        messagerieAdmin.classList.add("chat-ouvert");   // utile sur téléphone

        nomInterlocuteur.textContent = active.nom;
        emailInterlocuteur.textContent = active.email;
        dessinerListe();

        if (!active.conversationId) {
            afficherDiscussionVide();
            champReponse.focus();
            return;
        }

        let { data: messages, error } = await supabaseClient
            .from("messages_support")
            .select("id, auteur_role, contenu, cree_le")
            .eq("conversation_id", active.conversationId)
            .order("cree_le", { ascending: true })
            .limit(300);

        if (error) {
            erreurAdminMessage.textContent = "Impossible de charger les messages.";
            return;
        }

        filAdmin.replaceChildren();
        if (!messages || messages.length === 0) {
            afficherDiscussionVide();
        } else {
            messages.forEach(afficherMessage);
        }
        marquerLus();
    };

    boutonRetourListe.addEventListener("click", () => {
        messagerieAdmin.classList.remove("chat-ouvert");
    });

    // ---------- Envoyer une réponse (ou un premier message) ----------
    let envoyer = async () => {
        let contenu = champReponse.value.trim();
        erreurAdminMessage.textContent = "";
        if (contenu.length === 0 || !active.userId) return;

        boutonEnvoyerReponse.disabled = true;

        // Premier message à cet étudiant : on crée d'abord la conversation
        if (!active.conversationId) {
            let { data: idConversation, error: erreurOuverture } = await supabaseClient
                .rpc("ouvrir_conversation_support", { p_user_id: active.userId });
            if (erreurOuverture || !idConversation) {
                erreurAdminMessage.textContent = "Impossible d'ouvrir la conversation.";
                boutonEnvoyerReponse.disabled = false;
                return;
            }
            active.conversationId = idConversation;
        }

        let { data: message, error } = await supabaseClient
            .from("messages_support")
            .insert({ conversation_id: active.conversationId, contenu: contenu })
            .select("id, auteur_role, contenu, cree_le")
            .single();

        boutonEnvoyerReponse.disabled = false;

        if (error) {
            erreurAdminMessage.textContent = "Le message n'a pas pu être envoyé. Réessaie.";
            return;
        }

        champReponse.value = "";
        afficherMessage(message);
        chargerListe();
        champReponse.focus();
    };

    boutonEnvoyerReponse.addEventListener("click", envoyer);
    champReponse.addEventListener("keydown", (evenement) => {
        if (evenement.key === "Enter" && !evenement.shiftKey) {
            evenement.preventDefault();
            envoyer();
        }
    });

    // ---------- Temps réel : un étudiant écrit, la page se met à jour ----------
    supabaseClient
        .channel("messagerie-admin")
        .on("postgres_changes",
            { event: "INSERT", schema: "public", table: "messages_support" },
            (charge) => {
                let message = charge.new;
                if (message.conversation_id === active.conversationId) {
                    afficherMessage(message);
                    if (message.auteur_role === "utilisateur") marquerLus();
                }
                chargerListe();
            })
        .subscribe();

    document.addEventListener("visibilitychange", marquerLus);

    // ---------- Démarrage ----------
    await chargerListe();

    let parametres = new URLSearchParams(window.location.search);
    let etudiantDemande = parametres.get("etudiant");
    let conversationDemandee = parametres.get("conversation");

    if (conversationDemandee) {
        // Arrivée depuis une notification
        let trouvee = conversations.find(c => c.conversation_id === conversationDemandee);
        if (trouvee) {
            ouvrirConversation({
                conversationId: trouvee.conversation_id,
                userId: trouvee.user_id,
                nom: trouvee.nom,
                email: trouvee.email || ""
            });
        }
    } else if (etudiantDemande) {
        // Arrivée depuis le bouton « Écrire » de la liste des étudiants
        let existante = conversations.find(c => c.user_id === etudiantDemande);
        if (existante) {
            ouvrirConversation({
                conversationId: existante.conversation_id,
                userId: existante.user_id,
                nom: existante.nom,
                email: existante.email || ""
            });
        } else {
            let { data: profil } = await supabaseClient
                .from("profils")
                .select("user_id, nom, email")
                .eq("user_id", etudiantDemande)
                .maybeSingle();

            if (profil) {
                ouvrirConversation({
                    conversationId: null,
                    userId: profil.user_id,
                    nom: profil.nom || profil.email || "Étudiant",
                    email: profil.email || ""
                });
            }
        }
    }
});

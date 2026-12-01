// ========================================================
// ACCÈS AUX RESSOURCES - GL HUB
//
//  - Visiteur : voit toutes les matières, mais doit se connecter
//    pour lire ou télécharger.
//  - Connecté : l'archive L1 2025-2026 est payante par ressource.
//    Elle est libre pour l'admin, pour les membres de la L2, et pour toute
//    matière dont le prix est 0 ; sinon il faut avoir acheté la matière.
//    Le premier cours de chaque matière est gratuit (mise en bouche)
//    (paiement en ligne SasPay : Edge Functions saspay-paiement et saspay-webhook).
//    Plus de quiz ni de déblocage progressif.
//
// La vraie protection reste côté serveur (Edge Function resource-access et
// fonction SQL a_acces) : ici on ne fait qu'afficher l'interface.
// ========================================================
document.addEventListener("DOMContentLoaded", async () => {

    let slugMatiere = document.body.dataset.matiere;
    if (!slugMatiere) return;

    // ---------- Petits outils pour construire l'interface (jamais d'innerHTML avec du texte venant de la base) ----------
    let el = (balise, classe, texte) => {
        let element = document.createElement(balise);
        if (classe) element.className = classe;
        if (texte !== undefined) element.textContent = texte;
        return element;
    };

    let icone = (classes) => {
        let i = document.createElement("i");
        i.className = classes;
        return i;
    };

    let creerBouton = (classes, classesIcone, texte) => {
        let bouton = el("button", classes);
        bouton.type = "button";
        if (classesIcone) bouton.appendChild(icone(classesIcone));
        bouton.append(texte);
        return bouton;
    };

    let notifier = (message, classesIcone = "fa-solid fa-circle-info") => {
        if (window.afficherToast) window.afficherToast(message, classesIcone);
    };

    // ========================================================
    // LIRE / TÉLÉCHARGER
    // ========================================================
    // Message d'erreur lisible à partir de la réponse du serveur
    let expliquerErreur = (detail, statut) => {
        if (detail && detail.error) return detail.error;
        if (detail && (detail.message || detail.msg)) return `Erreur du serveur : ${detail.message || detail.msg} (code ${statut})`;
        return `Une erreur est survenue (code ${statut || "inconnu"}). Réessaie dans un instant.`;
    };

    // Récupère le fichier lui-même via l'Edge Function : le serveur vérifie la session puis renvoie le fichier.
    // Aucun lien partageable n'existe : personne d'autre ne peut ouvrir "ton" lien.
    let recupererFichier = async (ressource, action) => {
        try {
            let { data: sessionData } = await supabaseClient.auth.getSession();
            let session = sessionData.session;
            if (!session) return { erreur: "Connecte-toi pour accéder aux ressources.", statut: 401 };

            let urlSupabase = typeof SUPABASE_URL !== "undefined" ? SUPABASE_URL : supabaseClient.supabaseUrl;
            let cleAnon = typeof SUPABASE_ANON_KEY !== "undefined" ? SUPABASE_ANON_KEY : supabaseClient.supabaseKey;

            let reponse = await fetch(`${urlSupabase}/functions/v1/resource-access`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${session.access_token}`,
                    "apikey": cleAnon,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ ressource_id: ressource.id, action })
            });

            if (reponse.ok) {
                return { blob: await reponse.blob(), type: reponse.headers.get("Content-Type") || "" };
            }

            let detail = null;
            try { detail = await reponse.json(); } catch (_) { /* pas de JSON */ }
            console.error(`Fonction resource-access (code ${reponse.status})`, detail);
            return { erreur: expliquerErreur(detail, reponse.status), data: detail, statut: reponse.status };
        } catch (e) {
            console.error(e);
            return { erreur: "Impossible de joindre le serveur (réseau ou CORS). Vérifie ta connexion.", statut: 0 };
        }
    };

    let ouvrirRessource = async (ressource, action, bouton) => {
        let contenuOriginal = Array.from(bouton.childNodes);
        bouton.disabled = true;
        bouton.replaceChildren(icone("fa-solid fa-spinner fa-spin"), "Chargement...");

        // Pour la lecture, on ouvre l'onglet tout de suite (sinon certains navigateurs mobiles bloquent la fenêtre)
        let fenetre = action === "lecture" ? window.open("", "_blank") : null;

        let resultat = await recupererFichier(ressource, action);

        bouton.disabled = false;
        bouton.replaceChildren(...contenuOriginal);

        if (resultat.erreur || !resultat.blob) {
            if (fenetre) fenetre.close();
            let detailAdmin = resultat.data && resultat.data.detail ? ` (${resultat.data.detail})` : "";
            if (detailAdmin) console.error("resource-access :", resultat.data.detail);
            notifier((resultat.erreur || "Impossible d'ouvrir ce fichier pour le moment.") + detailAdmin, "fa-solid fa-triangle-exclamation");
            return;
        }

        // Le fichier est maintenant dans le navigateur : l'adresse "blob:" n'existe que dans CET onglet et ne peut pas être partagée
        let nomFichier = String(ressource.chemin_fichier || "ressource").split("/").pop();
        let extension = (nomFichier.split(".").pop() || "").toLowerCase();
        let typesAffichables = {
            pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
            gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", txt: "text/plain"
        };
        let seLitDansLeNavigateur = Object.prototype.hasOwnProperty.call(typesAffichables, extension);
        let typeFichier = seLitDansLeNavigateur ? typesAffichables[extension] : (resultat.type || "application/octet-stream");
        let adresseLocale = URL.createObjectURL(new Blob([resultat.blob], { type: typeFichier }));

        // PDF et images : on les affiche dans un onglet. Word, PowerPoint... ne s'affichent pas dans un navigateur :
        // le fichier est alors téléchargé avec son vrai nom.
        if (action === "lecture" && seLitDansLeNavigateur) {
            if (fenetre) fenetre.location.href = adresseLocale;
            else window.location.assign(adresseLocale); // popup bloquée : on ouvre dans l'onglet courant
            return;
        }

        if (fenetre) fenetre.close();
        if (action === "lecture") {
            notifier("Ce format (Word, PowerPoint...) s'ouvre avec ton application : le fichier est téléchargé.", "fa-solid fa-download");
        }
        let lien = document.createElement("a");
        lien.href = adresseLocale;
        lien.download = nomFichier;
        document.body.appendChild(lien);
        lien.click();
        lien.remove();
        setTimeout(() => URL.revokeObjectURL(adresseLocale), 60000);
    };

    // ========================================================
    // PAIEMENT (SasPay)
    // ========================================================
    // Appelle une Edge Function et récupère le message d'erreur du serveur
    let appelerFonction = async (nom, corps) => {
        try {
            let { data, error } = await supabaseClient.functions.invoke(nom, { body: corps });
            if (!error) return { data, erreur: null };

            let detail = null;
            if (error.context && typeof error.context.json === "function") {
                try { detail = await error.context.json(); } catch (_) { /* pas de JSON */ }
            }
            console.error(`Fonction ${nom} :`, detail || error);
            return { data: detail, erreur: (detail && detail.error) || "Une erreur est survenue. Réessaie dans un instant." };
        } catch (e) {
            console.error(e);
            return { data: null, erreur: "Connexion impossible. Vérifie ton réseau." };
        }
    };

    // Clic sur "Débloquer" : le serveur crée la page de paiement, puis on y envoie l'étudiant.
    // Le prix n'est jamais envoyé d'ici : le serveur le lit lui-même en base.
    let lancerPaiement = async (matiereAPayer, bouton) => {
        let contenuOriginal = Array.from(bouton.childNodes);
        bouton.disabled = true;
        bouton.replaceChildren(icone("fa-solid fa-spinner fa-spin"), "Ouverture du paiement...");

        let pageActuelle = window.location.pathname.split("/").pop() || "index.html";
        let { data, erreur } = await appelerFonction("saspay-paiement", {
            action: "creer",
            matiere_id: matiereAPayer.id,
            retour: pageActuelle
        });

        if (!erreur && data && data.deja_acces) {
            window.location.reload();   // l'accès existe déjà : la page se met à jour
            return;
        }
        if (!erreur && data && data.checkout_url) {
            window.location.assign(data.checkout_url);
            return;
        }

        bouton.disabled = false;
        bouton.replaceChildren(...contenuOriginal);
        notifier(erreur || "Le paiement est indisponible pour le moment.", "fa-solid fa-triangle-exclamation");
    };

    // Retour de la page de paiement (?paiement=ok) : on vérifie auprès du serveur,
    // qui interroge SasPay. Le webhook peut arriver avec quelques secondes de retard,
    // donc on réessaie un peu avant d'abandonner.
    let traiterRetourPaiement = async () => {
        let parametres = new URLSearchParams(window.location.search);
        if (parametres.get("paiement") !== "ok") return;
        window.history.replaceState({}, document.title, window.location.pathname);

        notifier("Vérification de ton paiement...", "fa-solid fa-hourglass-half");
        for (let essai = 0; essai < 6; essai++) {
            let { data } = await appelerFonction("saspay-paiement", { action: "verifier" });
            if (data && data.valides > 0) {
                notifier("Paiement confirmé : ta matière est débloquée !", "fa-solid fa-circle-check");
                return;
            }
            await new Promise(resolu => setTimeout(resolu, 3000));
        }
        notifier("Ton paiement n'est pas encore confirmé. Recharge la page dans quelques minutes.", "fa-solid fa-hourglass-half");
    };

    // ========================================================
    // AFFICHAGE SUR LA PAGE
    // ========================================================

    // On garde le bouton d'origine (caché) et on ajoute à côté une zone d'actions
    let cartes = [];
    document.querySelectorAll("button.bouton-download[data-fichier]").forEach(bouton => {
        let zone = el("div", "actions-ressource");
        bouton.style.display = "none";
        bouton.insertAdjacentElement("afterend", zone);
        cartes.push({ zone, chemin: bouton.dataset.fichier });
    });

    // ---------- Visiteur : tout est visible, mais il faut se connecter ----------
    let afficherModeVisiteur = () => {
        cartes.forEach(({ zone }) => {
            let bouton = creerBouton("bouton-download bouton-verrouille", "fa-solid fa-lock", "Se connecter pour accéder");
            bouton.addEventListener("click", () => {
                if (window.ouvrirModaleAuth) window.ouvrirModaleAuth();
                else notifier("Connecte-toi pour accéder aux ressources.", "fa-solid fa-lock");
            });
            zone.replaceChildren(bouton);
        });
    };

    let afficherIndisponible = () => {
        cartes.forEach(({ zone }) => {
            let bouton = creerBouton("bouton-download bouton-verrouille", "fa-solid fa-triangle-exclamation", "Indisponible pour le moment");
            bouton.disabled = true;
            zone.replaceChildren(bouton);
        });
    };

    // ---------- Connecté : lecture et téléchargement, sans condition ----------
    let versionAffichage = 0;

    let afficherModeConnecte = async () => {
        let maVersion = ++versionAffichage;

        let { data: matiere } = await supabaseClient
            .from("matieres")
            .select("*")
            .eq("slug", slugMatiere)
            .single();
        if (!matiere) {
            notifier("Matière introuvable dans la base de données.", "fa-solid fa-triangle-exclamation");
            afficherIndisponible();
            return;
        }

        // Les ressources de la matière + la liste de celles auxquelles CETTE personne a droit
        // (admin, membre de la L2, premier cours gratuit, matière achetée : c'est la base qui décide)
        let [reponseRessources, reponseAcces] = await Promise.all([
        supabaseClient
                .from("ressources")
                .select("id, titre, chemin_fichier, type, ordre")
                .eq("matiere_id", matiere.id),

        supabaseClient.rpc("mes_ressources_accessibles")
        ]);

        console.log("[DIAGNOSTIC GL HUB] Ressources :", {
                data: reponseRessources.data,
                error: reponseRessources.error
        });

        console.log("[DIAGNOSTIC GL HUB] Accès :", {
                data: reponseAcces.data,
                error: reponseAcces.error
        });

        if (maVersion !== versionAffichage) return; // une version plus récente de l'affichage a pris le relais

        let error = reponseRessources.error || reponseAcces.error;
        if (error) {
            console.error(error);
            notifier(`Impossible de charger les ressources (${error.message}). Recharge la page.`, "fa-solid fa-triangle-exclamation");
            afficherIndisponible();
            return;
        }

        let ressources = reponseRessources.data;
        let idsAccessibles = new Set(reponseAcces.data || []);
        let nomMatiereAffichee = matiere.nom || matiere.slug || "cette matière";

        // Le premier cours de la matière (plus petit ordre parmi les cours) est gratuit
        let cours = (ressources || []).filter(r => String(r.type || "").trim().toLowerCase() === "cours" && r.ordre !== null);
        let ordrePremierCours = cours.length > 0 ? Math.min(...cours.map(r => r.ordre)) : null;
        let estPremierCours = (r) => ordrePremierCours !== null
            && String(r.type || "").trim().toLowerCase() === "cours" && r.ordre === ordrePremierCours;

        // Matière débloquée (achetée, ou accès privilégié) : une ressource autre que le premier cours est accessible
        let matiereDebloquee = (ressources || []).some(r => !estPremierCours(r) && idsAccessibles.has(r.id));

        // Rapprochement carte <-> base de données : d'abord le chemin exact, puis une comparaison souple
        // (on ignore majuscules, accents, espaces et séparateurs . - _ pour tolérer une petite différence d'écriture)
        let simplifier = (chemin) => String(chemin || "")
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toLowerCase().replace(/[^a-z0-9]/g, "");

        let ressourceParChemin = {};
        let ressourceParCheminSimplifie = {};
        (ressources || []).forEach(r => {
            ressourceParChemin[r.chemin_fichier] = r;
            ressourceParCheminSimplifie[simplifier(r.chemin_fichier)] = r;
        });

        cartes.forEach(({ zone, chemin }) => {
            let ressource = ressourceParChemin[chemin] || ressourceParCheminSimplifie[simplifier(chemin)];

            if (!ressource) {
                console.warn("Aucune ressource de la base ne correspond à ce fichier de la page :", chemin);
                let bouton = creerBouton("bouton-download bouton-verrouille", "fa-solid fa-triangle-exclamation", "Indisponible");
                bouton.disabled = true;
                zone.replaceChildren(bouton);
                return;
            }

            // Ressource de la matière que cette personne n'a pas encore débloquée
            if (!idsAccessibles.has(ressource.id)) {
                let boutonDebloquer = creerBouton(
                    "bouton-download bouton-verrouille",
                    "fa-solid fa-lock",
                    `Débloquer la matière : ${matiere.prix} FCFA`
                );
                boutonDebloquer.addEventListener("click", () => lancerPaiement(matiere, boutonDebloquer));
                zone.replaceChildren(
                    boutonDebloquer,
                    el("p", "info-module", `Débloque tous les cours, TD et examens de « ${nomMatiereAffichee} ». Le premier cours est gratuit.`)
                );
                return;
            }

            let boutonLire = creerBouton("bouton-download", "fa-solid fa-book-open", "Lire");
            boutonLire.addEventListener("click", () => ouvrirRessource(ressource, "lecture", boutonLire));

            let boutonTelecharger = creerBouton("bouton-download bouton-download-clair", "fa-solid fa-download", "Télécharger");
            boutonTelecharger.addEventListener("click", () => ouvrirRessource(ressource, "telechargement", boutonTelecharger));

            let rangeeActions = el("div", "rangee-actions");
            rangeeActions.append(boutonLire, boutonTelecharger);
            let elementsZone = [rangeeActions];
            if (estPremierCours(ressource) && !matiereDebloquee) {
                elementsZone.push(el("p", "info-module", "Premier cours offert : débloque la matière pour lire la suite."));
            }
            zone.replaceChildren(...elementsZone);
        });
    };

    // ---------- Premier affichage + réaction aux connexions / déconnexions ----------
    let { data: sessionData } = await supabaseClient.auth.getSession();
    let idUtilisateurCourant = sessionData.session ? sessionData.session.user.id : null;

    if (sessionData.session) {
        await traiterRetourPaiement();
        afficherModeConnecte();
    } else {
        afficherModeVisiteur();
    }

    supabaseClient.auth.onAuthStateChange((_evenement, session) => {
        let idNouveau = session ? session.user.id : null;
        if (idNouveau === idUtilisateurCourant) return;
        idUtilisateurCourant = idNouveau;

        // setTimeout : évite d'appeler Supabase directement à l'intérieur de ce rappel
        setTimeout(() => {
            if (session) afficherModeConnecte();
            else { versionAffichage++; afficherModeVisiteur(); }
        }, 0);
    });
});

document.addEventListener("DOMContentLoaded", () => {

    // ---------- Petite notification stylisée ----------
    window.afficherToast = (message, icone = "fa-solid fa-circle-check") => {
        let toast = document.createElement("div");
        toast.className = "toast-notification";
        toast.innerHTML = `<i class="${icone}"></i>`;
        toast.append(message);

        document.body.appendChild(toast);

        requestAnimationFrame(() => toast.classList.add("toast-visible"));
        setTimeout(() => {
            toast.classList.remove("toast-visible");
            setTimeout(() => toast.remove(), 400);
        }, 4000);
    };


    // ---------- Informations utilisateur ----------
    let nomDe = (utilisateur) => {
        let m = utilisateur.user_metadata || {};
        return m.nom || m.full_name || m.name || "";
    };

    let profilGoogleVerifie = false;

    let completerProfilGoogle = async (utilisateur) => {
        let estGoogle = (utilisateur.identities || []).some(i => i.provider === "google");
        if (!estGoogle || profilGoogleVerifie) return;

        profilGoogleVerifie = true;

        let m = utilisateur.user_metadata || {};
        let nomComplet = m.full_name || m.name || "";

        let { data: profil } = await supabaseClient
            .from("profils")
            .select("nom, prenom, nom_famille, email_personnel")
            .eq("user_id", utilisateur.id)
            .maybeSingle();

        if (!profil) return;

        let majNoms = {};

        if (!profil.nom && nomComplet) majNoms.nom = nomComplet;
        if (!profil.prenom && m.given_name) majNoms.prenom = m.given_name;
        if (!profil.nom_famille && m.family_name) majNoms.nom_famille = m.family_name;

        if (Object.keys(majNoms).length > 0) {
            let { error } = await supabaseClient
                .from("profils")
                .update(majNoms)
                .eq("user_id", utilisateur.id);

            if (error) console.warn("Profil Google : noms non enregistrés :", error.message);
        }

        if (!profil.email_personnel && utilisateur.email) {
            let { error } = await supabaseClient
                .from("profils")
                .update({ email_personnel: utilisateur.email })
                .eq("user_id", utilisateur.id);

            if (error) console.warn("Profil Google : adresse personnelle non enregistrée :", error.message);
        }
    };


    // ---------- Retour d'une connexion Google qui a échoué ----------
    let afficherErreurRetourGoogle = () => {
        let dansLUrl = new URLSearchParams(window.location.search);
        let dansLeHash = new URLSearchParams(window.location.hash.replace(/^#/, ""));

        let code = dansLUrl.get("error") || dansLeHash.get("error");
        let description = dansLUrl.get("error_description") || dansLeHash.get("error_description");

        if (!code && !description) return;

        let message;

        if (code === "access_denied") {
            message = "Connexion Google annulée.";
        } else if (description && description.includes("Database error saving new user")) {
            message = "Impossible de créer ton compte avec cette adresse Google : un compte GL HUB existe peut-être déjà avec cette adresse. Contacte l'administrateur pour qu'il t'aide à retrouver ton accès.";
        } else if (description && description.includes("Identity is already linked")) {
            message = "Ce compte Google est déjà lié à un autre compte GL HUB.";
        } else {
            message = "Connexion impossible" + (description ? " : " + description : ".");
        }

        afficherToast(message, "fa-solid fa-triangle-exclamation");
        window.history.replaceState({}, document.title, window.location.pathname);
    };

    afficherErreurRetourGoogle();


    // ---------- Rechargement des pages restaurées ----------
    window.addEventListener("pageshow", (evenement) => {
        if (evenement.persisted) {
            window.location.reload();
        }
    });


    // ---------- Éléments de la modale Connexion ----------
    let boutonConnexionDepuisPanneau = document.querySelector("#boutonConnexionDepuisPanneau");
    let voileAuth = document.querySelector("#voileAuth");
    let modaleAuth = document.querySelector("#modaleAuth");
    let fermerModaleAuth = null;
    let boutonGoogleAuth = null;
    let erreurGoogleAuth = null;


    // ---------- Éléments du panneau Matières ----------
    let boutonMatieres = document.querySelector("#boutonMatieres");
    let voileMatieres = document.querySelector("#voileMatieres");
    let panneauMatieres = document.querySelector("#panneauMatieres");
    let fermerPanneauMatieres = document.querySelector("#fermerPanneauMatieres");
    let matieresVerrouillees = document.querySelector("#matieresVerrouillees");
    let listeMatieres = document.querySelector("#listeMatieres");


    // ---------- Zone d'authentification dans la navigation ----------
    let zoneAuthNav = document.querySelector("#zoneAuthNav");


    // ---------- Gestion des canaux et de la session ----------
    let utilisateurAfficheId = null;
    let utilisateurEnCoursId = null;

    let canalPastilleMessagerie = null;
    let canalPresenceEtudiants = null;
    let rafraichirPastilleActuel = null;

    let sequenceAuth = 0;

    let nettoyerCanauxUtilisateur = async () => {
        if (rafraichirPastilleActuel) {
            window.removeEventListener(
                "support-non-lus-change",
                rafraichirPastilleActuel
            );

            rafraichirPastilleActuel = null;
        }

        let canaux = [
            canalPastilleMessagerie,
            canalPresenceEtudiants
        ].filter(Boolean);

        canalPastilleMessagerie = null;
        canalPresenceEtudiants = null;

        await Promise.all(
            canaux.map(async (canal) => {
                try {
                    await supabaseClient.removeChannel(canal);
                } catch (error) {
                    console.warn("Impossible de fermer un canal Realtime :", error);
                }
            })
        );
    };


    // ---------- Ouvrir / fermer la modale d'authentification ----------
    let ouvrirModaleAuth = () => {
        if (!voileAuth || !modaleAuth) return;

        voileAuth.classList.add("visible");
        modaleAuth.classList.add("visible");
    };

    window.ouvrirModaleAuth = ouvrirModaleAuth;

    let fermerLaModaleAuth = () => {
        if (!voileAuth || !modaleAuth) return;

        voileAuth.classList.remove("visible");
        modaleAuth.classList.remove("visible");
    };

    let attacherBoutonAuth = () => {
        let boutonAuth = document.querySelector("#boutonAuth");

        if (boutonAuth) {
            boutonAuth.addEventListener("click", ouvrirModaleAuth);
        }
    };

    attacherBoutonAuth();

    if (voileAuth) {
        voileAuth.addEventListener("click", fermerLaModaleAuth);
    }

    if (boutonConnexionDepuisPanneau) {
        boutonConnexionDepuisPanneau.addEventListener("click", () => {
            fermerLePanneauMatieres();
            ouvrirModaleAuth();
        });
    }


    // ---------- Ouvrir / fermer le panneau Matières ----------
    let ouvrirLePanneauMatieres = () => {
        if (!voileMatieres || !panneauMatieres) return;

        voileMatieres.classList.add("visible");
        panneauMatieres.classList.add("ouvert");
    };

    let fermerLePanneauMatieres = () => {
        if (!voileMatieres || !panneauMatieres) return;

        voileMatieres.classList.remove("visible");
        panneauMatieres.classList.remove("ouvert");
    };

    if (boutonMatieres) {
        boutonMatieres.addEventListener("click", ouvrirLePanneauMatieres);
    }

    if (fermerPanneauMatieres) {
        fermerPanneauMatieres.addEventListener("click", fermerLePanneauMatieres);
    }

    if (voileMatieres) {
        voileMatieres.addEventListener("click", fermerLePanneauMatieres);
    }


    // ---------- Recherche de cours dans la navigation ----------
    let champRecherche = document.querySelector("#rechercheCours");
    let resultatsRecherche = document.querySelector("#resultatsRecherche");

    let lancerRecherche = async (terme) => {
        if (!resultatsRecherche) return;

        let { data: resultats, error } = await supabaseClient
            .from("catalogue_public")
            .select("id, titre, matiere_nom, matiere_slug")
            .ilike("titre", `%${terme}%`)
            .limit(8);

        resultatsRecherche.innerHTML = "";

        if (error || !resultats || resultats.length === 0) {
            if (error) console.error(error);

            let message = document.createElement("p");
            message.className = "message-recherche";

            message.textContent = error
                ? "La recherche est momentanément indisponible."
                : `Aucun résultat pour "${terme}".`;

            resultatsRecherche.appendChild(message);
            resultatsRecherche.classList.add("visible");

            return;
        }

        resultats.forEach(r => {
            let lien = document.createElement("a");
            lien.href = `${r.matiere_slug}.html`;

            let contenu = document.createElement("span");
            contenu.className = "contenu-resultat";

            let titreEl = document.createElement("span");
            titreEl.textContent = r.titre;

            let matiereEl = document.createElement("span");
            matiereEl.className = "matiere-resultat";
            matiereEl.textContent = r.matiere_nom;

            contenu.append(titreEl, matiereEl);
            lien.appendChild(contenu);
            resultatsRecherche.appendChild(lien);
        });

        resultatsRecherche.classList.add("visible");
    };

    if (champRecherche && resultatsRecherche) {
        let delaiRecherche = null;

        champRecherche.addEventListener("input", () => {
            clearTimeout(delaiRecherche);

            let terme = champRecherche.value.trim();

            if (!terme) {
                resultatsRecherche.classList.remove("visible");
                return;
            }

            delaiRecherche = setTimeout(() => lancerRecherche(terme), 300);
        });

        document.addEventListener("click", (e) => {
            if (!e.target.closest(".item-recherche")) {
                resultatsRecherche.classList.remove("visible");
            }
        });
    }


    // ---------- Déconnexion ----------
    let attacherBoutonDeconnexion = () => {
        let boutonDeconnexion = zoneAuthNav?.querySelector("#boutonDeconnexion");

        if (!boutonDeconnexion) return;

        boutonDeconnexion.addEventListener("click", async (e) => {
            e.preventDefault();

            if (boutonDeconnexion.disabled) return;

            boutonDeconnexion.disabled = true;

            try {
                let { error } = await supabaseClient.auth.signOut();

                if (error) throw error;

                window.location.href = "index.html";

            } catch (error) {
                console.error("Erreur lors de la déconnexion :", error);

                boutonDeconnexion.disabled = false;

                afficherToast(
                    "Impossible de se déconnecter. Réessaie.",
                    "fa-solid fa-circle-exclamation"
                );
            }
        });
    };


    // ---------- Mettre à jour l'interface selon l'état de connexion ----------
    let afficherEtatConnecte = async (utilisateur) => {
        if (!utilisateur) return;

        if (
            utilisateurAfficheId === utilisateur.id ||
            utilisateurEnCoursId === utilisateur.id
        ) {
            return;
        }

        utilisateurEnCoursId = utilisateur.id;

        await nettoyerCanauxUtilisateur();

        if (utilisateurEnCoursId !== utilisateur.id) return;

        completerProfilGoogle(utilisateur).catch(error => {
            console.warn("Complément du profil Google impossible :", error);
        });

        if (matieresVerrouillees) {
            matieresVerrouillees.style.display = "none";
        }

        if (listeMatieres) {
            listeMatieres.style.display = "block";
        }

        let { data: admin, error: erreurAdmin } = await supabaseClient
            .from("admins")
            .select("user_id")
            .eq("user_id", utilisateur.id)
            .maybeSingle();

        if (erreurAdmin) {
            console.error("Vérification du statut administrateur impossible :", erreurAdmin);
        }

        if (utilisateurEnCoursId !== utilisateur.id) return;

        utilisateurAfficheId = utilisateur.id;
        utilisateurEnCoursId = null;

        let lienAdmin = admin
            ? `<a href="admin.html" class="lien-menu-bouton"><i class="fa-solid fa-user-shield"></i>Admin</a>`
            : "";

        if (zoneAuthNav) {
            let nom = nomDe(utilisateur) || utilisateur.email || "";

            zoneAuthNav.innerHTML = `
                ${lienAdmin}
                <a href="profil.html" class="lien-menu-bouton" id="lienProfil">
                    <i class="fa-solid fa-user"></i>
                </a>
                <button
                    id="boutonDeconnexion"
                    class="lien-menu-bouton"
                    title="Se déconnecter"
                    type="button"
                >
                    <i class="fa-solid fa-right-from-bracket"></i>
                </button>
            `;

            let lienProfil = zoneAuthNav.querySelector("#lienProfil");

            if (lienProfil) {
                lienProfil.append(nom);
            }

            // L'écouteur de déconnexion est installé avant les opérations Realtime.
            // Une erreur de messagerie ne peut donc plus bloquer le bouton.
            attacherBoutonDeconnexion();


            // ---------- Pastille : messages non lus ----------
            let lienPastille = admin
                ? zoneAuthNav.querySelector('a[href="admin.html"]')
                : lienProfil;

            if (lienPastille) {
                let pastille = document.createElement("span");

                pastille.className = "badge-messages";
                pastille.hidden = true;
                pastille.title = "Messages non lus";

                lienPastille.appendChild(pastille);

                let rafraichirPastille = async () => {
                    if (!pastille.isConnected) return;

                    try {
                        let { data: total, error } = await supabaseClient.rpc("support_non_lus");

                        if (error) {
                            console.warn("Actualisation de la pastille impossible :", error.message);
                            return;
                        }

                        if (!pastille.isConnected) return;

                        if (total > 0) {
                            pastille.textContent = total > 99 ? "99+" : String(total);
                            pastille.hidden = false;
                        } else {
                            pastille.hidden = true;
                        }

                    } catch (error) {
                        console.error("Erreur lors du comptage des messages non lus :", error);
                    }
                };

                rafraichirPastilleActuel = rafraichirPastille;

                rafraichirPastille();

                window.addEventListener(
                    "support-non-lus-change",
                    rafraichirPastilleActuel
                );

                // Le canal est conservé dans une variable pour pouvoir le fermer.
                // Une erreur Realtime ne bloque pas le reste de l'interface.
                try {
                    canalPastilleMessagerie = supabaseClient
                        .channel("pastille-messagerie-" + utilisateur.id)
                        .on(
                            "postgres_changes",
                            {
                                event: "INSERT",
                                schema: "public",
                                table: "messages_support"
                            },
                            rafraichirPastille
                        );

                    canalPastilleMessagerie.subscribe((statut, erreur) => {
                        if (statut === "CHANNEL_ERROR" || statut === "TIMED_OUT") {
                            console.error(
                                "Erreur du canal de la pastille :",
                                statut,
                                erreur
                            );
                        }
                    });

                } catch (error) {
                    console.error(
                        "Impossible d'initialiser le canal de la pastille :",
                        error
                    );

                    canalPastilleMessagerie = null;
                }
            }
        }


        // ---------- Signaler la présence des étudiants ----------
        if (!admin) {
            let nomAffiche = nomDe(utilisateur) || utilisateur.email;

            try {
                canalPresenceEtudiants = supabaseClient.channel("presence-etudiants", {
                    config: {
                        private: true,
                        presence: {
                            key: utilisateur.id
                        }
                    }
                });

                canalPresenceEtudiants.subscribe(async (statut) => {
                    if (statut === "SUBSCRIBED") {
                        try {
                            await canalPresenceEtudiants.track({
                                nom: nomAffiche,
                                page: document.title || window.location.pathname,
                                depuis: new Date().toISOString()
                            });
                        } catch (error) {
                            console.error("Impossible de signaler la présence :", error);
                        }
                    }

                    if (statut === "CHANNEL_ERROR" || statut === "TIMED_OUT") {
                        console.error("Erreur du canal de présence :", statut);
                    }
                });

            } catch (error) {
                console.error("Impossible d'initialiser le canal de présence :", error);
                canalPresenceEtudiants = null;
            }
        }
    };


    // ---------- Afficher l'interface déconnectée ----------
    let afficherEtatDeconnecte = () => {
        utilisateurAfficheId = null;
        utilisateurEnCoursId = null;

        nettoyerCanauxUtilisateur();

        if (matieresVerrouillees) {
            matieresVerrouillees.style.display = "none";
        }

        if (listeMatieres) {
            listeMatieres.style.display = "block";
        }

        if (zoneAuthNav) {
            zoneAuthNav.innerHTML = `
                <button id="boutonAuth" class="lien-menu-bouton" type="button">
                    <i class="fa-solid fa-user"></i>Se connecter
                </button>
            `;

            attacherBoutonAuth();
        }
    };


    // ---------- Réagir aux changements d'authentification ----------
    // INITIAL_SESSION permet de récupérer la session existante.
    // Le traitement est différé pour ne pas lancer de requêtes Supabase
    // directement depuis le callback interne d'authentification.
    supabaseClient.auth.onAuthStateChange((_evenement, session) => {
        let sequence = ++sequenceAuth;

        window.setTimeout(() => {
            if (sequence !== sequenceAuth) return;

            if (session) {
                afficherEtatConnecte(session.user).catch(error => {
                    console.error("Erreur lors de l'affichage de la session :", error);
                });
            } else {
                afficherEtatDeconnecte();
            }
        }, 0);
    });


    // ---------- Connexion avec Google ----------
    let connecterAvecGoogle = async () => {
        if (!boutonGoogleAuth) return;

        let contenuOriginal = Array.from(boutonGoogleAuth.childNodes);

        erreurGoogleAuth.textContent = "";
        boutonGoogleAuth.disabled = true;

        let icone = document.createElement("i");
        icone.className = "fa-solid fa-spinner fa-spin";

        boutonGoogleAuth.replaceChildren(
            icone,
            "Redirection vers Google..."
        );

        let { error } = await supabaseClient.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: window.location.origin + window.location.pathname,
                queryParams: {
                    prompt: "select_account"
                }
            }
        });

        if (error) {
            console.error(error);

            boutonGoogleAuth.disabled = false;
            boutonGoogleAuth.replaceChildren(...contenuOriginal);

            erreurGoogleAuth.textContent =
                "Connexion avec Google impossible pour le moment. Réessaie dans un instant.";
        }
    };


    // ---------- Construire la fenêtre de connexion ----------
    let construireModaleAuth = () => {
        if (!modaleAuth) return;

        let creer = (balise, classe, texte) => {
            let element = document.createElement(balise);

            if (classe) element.className = classe;
            if (texte) element.textContent = texte;

            return element;
        };

        fermerModaleAuth = creer("button", "bouton-fermer");
        fermerModaleAuth.id = "fermerModaleAuth";
        fermerModaleAuth.type = "button";
        fermerModaleAuth.setAttribute("aria-label", "Fermer");

        let iconeFermer = document.createElement("i");
        iconeFermer.className = "fa-solid fa-xmark";

        fermerModaleAuth.appendChild(iconeFermer);

        let titre = creer("h3", "titre-connexion", "Connecte-toi à GL HUB");
        titre.id = "titreModaleAuth";

        let introduction = creer(
            "p",
            "texte-connexion",
            "Un seul clic avec ton compte Google : pas de formulaire à remplir, pas de mot de passe à retenir."
        );

        boutonGoogleAuth = creer("button", "bouton-google");
        boutonGoogleAuth.id = "boutonGoogleConnexion";
        boutonGoogleAuth.type = "button";

        let iconeGoogle = document.createElement("i");
        iconeGoogle.className = "fa-brands fa-google";

        boutonGoogleAuth.append(
            iconeGoogle,
            "Continuer avec Google"
        );

        boutonGoogleAuth.addEventListener("click", connecterAvecGoogle);

        erreurGoogleAuth = creer("p", "message-erreur");
        erreurGoogleAuth.setAttribute("role", "alert");

        let aideNavigateur = creer(
            "p",
            "aide-connexion",
            "Si Google refuse la connexion (par exemple depuis le navigateur intégré d'une application), ouvre GL HUB dans Chrome ou Safari."
        );

        let aideDonnees = creer(
            "p",
            "aide-connexion",
            "GL HUB utilise seulement ton nom et ton adresse e-mail Google pour créer ton profil. Rien n'est publié sur ton compte."
        );

        modaleAuth.replaceChildren(
            fermerModaleAuth,
            titre,
            introduction,
            boutonGoogleAuth,
            erreurGoogleAuth,
            aideNavigateur,
            aideDonnees
        );

        modaleAuth.setAttribute("role", "dialog");
        modaleAuth.setAttribute("aria-modal", "true");
        modaleAuth.setAttribute("aria-labelledby", "titreModaleAuth");
    };

    construireModaleAuth();

    if (fermerModaleAuth) {
        fermerModaleAuth.addEventListener("click", fermerLaModaleAuth);
    }
});

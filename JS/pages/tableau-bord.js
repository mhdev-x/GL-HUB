// ========================================================
// ACCUEIL — « Ma journée » de l'étudiant connecté
//
// Visiteur : la présentation (#accueilVisiteur) reste affichée.
// Connecté : le cours du moment et la journée heure par heure, les prochaines échéances
// de la classe (annonces.js), les documents du cours affiché et une question à l'assistant.
// La protection est en base (RLS) : ici on ne fait qu'afficher ce que Supabase renvoie.
// Tout texte passe par textContent (jamais innerHTML).
// ========================================================
document.addEventListener("DOMContentLoaded", () => {

    const visiteur = document.querySelector("#accueilVisiteur");
    const tableau = document.querySelector("#tableauBord");
    if (!visiteur || !tableau || typeof supabaseClient === "undefined") return;

    const A = window.GLAnnonces;
    const { el } = A;
    const nomDe = window.GLMatieres.nom;

    const lien = (href, classe, ...contenu) => {
        const a = el("a", classe, ...contenu);
        a.href = href;
        return a;
    };

    // Adresse d'une page de la classe, avec des paramètres en plus
    const adresse = (page, slug, params = {}) => {
        const base = window.GLClasse.url(page, slug);
        const suite = new URLSearchParams(params).toString();
        return suite ? `${base}${base.includes("?") ? "&" : "?"}${suite}` : base;
    };

    // ---------- Dates en heure locale ----------
    const cleDuJour = (date) =>
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const plusJours = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
    const lundiDe = (date) => plusJours(date, -((date.getDay() + 6) % 7));
    const debutDe = (s) => new Date(`${s.date_seance}T${s.heure_debut}`);
    const finDe = (s) => new Date(`${s.date_seance}T${s.heure_fin}`);
    const enHeures = (texte) => Number(texte.slice(0, 2)) + Number(texte.slice(3, 5)) / 60;

    const assistantMatieres = async (session, slug) => {
        try {
            const reponse = await fetch(`${SUPABASE_URL}/functions/v1/assistant`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${session.access_token}`,
                    "apikey": SUPABASE_ANON_KEY,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ action: "etat", classe: slug }),
                signal: AbortSignal.timeout(10000)
            });
            const corps = await reponse.json();
            return reponse.ok && corps.disponible ? corps : null;
        } catch (_) {
            return null;
        }
    };

    // ---------- La page ----------
    // d : { classe, seances, matieres, depots, annonces, assistant, options }
    const creerPage = (d) => {
        const maintenant = () => new Date();
        const prevues = d.seances.filter((s) => s.statut !== "annule");
        const prochaine = prevues.find((s) => finDe(s) > maintenant());

        // Toujours la semaine et le jour d'aujourd'hui, même quand les cours du jour sont finis
        const aujourdhui = cleDuJour(maintenant());
        const lundi = lundiDe(maintenant());
        const dimanche = cleDuJour(plusJours(lundi, 6));
        const aDimanche = aujourdhui === dimanche || d.seances.some((s) => s.date_seance === dimanche);
        const jours = Array.from({ length: aDimanche ? 7 : 6 }, (_, i) => plusJours(lundi, i));
        const choix = { jour: aujourdhui, seance: null };

        const bandeau = el("div", "bandeau-journee");
        const zoneEcheances = el("section", "partie");
        const zoneCours = el("div", "deux-parties");

        // Une séance porte un intitulé libre : on retrouve sa matière par son nom
        const matiereDe = (seance) => {
            const nom = A.simplifier(seance.intitule).trim();
            return d.matieres.find((m) => A.simplifier(m.nom).trim() === nom);
        };
        // Échéance qui tombe pendant ce cours (ou juste à la fin)
        const echeanceDe = (seance) => {
            const m = matiereDe(seance);
            return m && A.aVenir(d.annonces.liste).find((a) => a.matiere_id === m.id && a.type !== "info"
                && A.quand(a) >= debutDe(seance) && A.quand(a) <= finDe(seance));
        };
        const etatDe = (s) => finDe(s) <= maintenant() ? "finie" : debutDe(s) <= maintenant() ? "en-cours" : "";
        const moment = (s) => `${A.heure(debutDe(s))} à ${A.heure(finDe(s))}`;

        // Plus de cours aujourd'hui : on le dit, et on indique le prochain
        const sansCours = (duJour) => {
            const finis = choix.jour === aujourdhui && duJour.some((s) => s.statut !== "annule");
            const date = A.jour(new Date(`${choix.jour}T12:00`));
            const entete = el("div", "titre-journee", el("div", "", el("h1", "", finis ? "Cours terminés" : "Pas de cours"),
                el("p", "", choix.jour === aujourdhui ? `Aujourd'hui, ${date}` : date)));
            if (choix.jour !== aujourdhui || !prochaine) return entete;
            const debut = debutDe(prochaine);
            const jour = A.ecart(debut) === 1 ? "demain" : A.jour(debut);
            const texte = el("p", "", "Prochain cours", el("b", "", nomDe(prochaine.intitule)),
                `${jour.charAt(0).toUpperCase()}${jour.slice(1)} à ${A.heure(debut)}${prochaine.salle ? `, salle ${prochaine.salle}` : ""}`);
            entete.append(texte);
            return entete;
        };

        const dessinerBandeau = () => {
            const duJour = d.seances.filter((s) => s.date_seance === choix.jour);
            const seance = duJour.includes(choix.seance) ? choix.seance
                : duJour.find((s) => s.statut !== "annule" && finDe(s) > maintenant())
                || (choix.jour === aujourdhui ? null : duJour.find((s) => s.statut !== "annule") || duJour[0]) || null;
            choix.seance = seance;

            const barreJours = el("div", "jours-semaine", ...jours.map((j) => {
                const long = j.toLocaleDateString("fr-FR", { weekday: "long" });
                const nom = long.charAt(0).toUpperCase() + long.slice(1);
                const b = A.bouton("", nom.slice(0, 3), el("span", "", nom.slice(3)), ` ${j.getDate()}`);
                b.setAttribute("aria-label", A.jour(j));
                b.setAttribute("aria-pressed", String(cleDuJour(j) === choix.jour));
                if (cleDuJour(j) === aujourdhui) b.setAttribute("aria-current", "date");
                b.addEventListener("click", () => {
                    choix.jour = cleDuJour(j);
                    choix.seance = null;
                    dessiner(".jours-semaine [aria-pressed='true']");
                });
                return b;
            }));
            barreJours.style.gridTemplateColumns = `repeat(${jours.length}, minmax(0, 1fr))`;
            barreJours.setAttribute("role", "group");
            barreJours.setAttribute("aria-label", "Jour affiché");

            const entete = seance ? enteteDuCours(seance) : sansCours(duJour);
            bandeau.replaceChildren(barreJours, entete, ...(duJour.length ? [creerRegle(duJour, seance)] : []));
        };

        const enteteDuCours = (seance) => {
            const nom = nomDe(seance.intitule);
            const titre = el("h1", "", nom);
            titre.style.setProperty("--n", Math.max(...nom.split(/\s/).map((mot) => mot.length)));
            const gauche = el("div", "", titre);
            const echeance = echeanceDe(seance);
            if (echeance) {
                const rappel = A.bouton("rappel-annonce", A.icone(A.TYPES[echeance.type].icone),
                    el("span", "", `${{ devoir: "Devoir pendant ce cours : ", td: "À rendre à ce cours : " }[echeance.type] || ""}${echeance.titre}`));
                rappel.addEventListener("click", () => A.ouvrirFiche(echeance, d.options));
                gauche.append(rappel);
            }
            const etatSeance = etatDe(seance);
            const droite = seance.statut === "annule"
                ? el("p", "", "Ce cours est", el("b", "", "Annulé"), moment(seance))
                : el("p", "", etatSeance === "finie" ? "Terminé à" : etatSeance ? "En cours, jusqu'à" : "Commence à",
                    el("b", "", A.heure(etatSeance ? finDe(seance) : debutDe(seance))),
                    seance.salle ? `Salle ${seance.salle}` : "");
            return el("div", "titre-journee", gauche, droite);
        };

        const creerRegle = (duJour, seance) => {
            // La journée à l'échelle : de 8 h à 18 h, plus si un cours déborde
            const premiere = Math.min(8, ...duJour.map((s) => Math.floor(enHeures(s.heure_debut))));
            const derniere = Math.max(18, ...duJour.map((s) => Math.ceil(enHeures(s.heure_fin))));
            const place = (h) => `${(h - premiere) / (derniere - premiere) * 100}%`;
            const regle = el("div", "regle-journee");
            for (let h = premiere; h < derniere; h++) {
                const repere = el("i", "", `${h} h`);
                repere.setAttribute("aria-hidden", "true");
                repere.style.left = place(h);
                regle.append(repere);
            }
            // Deux cours en même temps : l'un sous l'autre
            const finDeRangee = [];
            duJour.forEach((s) => {
                let rangee = finDeRangee.findIndex((fin) => fin <= s.heure_debut);
                if (rangee === -1) rangee = finDeRangee.length;
                finDeRangee[rangee] = s.heure_fin;
                const liee = echeanceDe(s);
                const b = A.bouton(s.statut === "annule" ? "annulee" : etatDe(s), el("span", "", nomDe(s.intitule)),
                    el("small", "", `${s.statut === "annule" ? "Annulé, " : liee ? `${A.TYPES[liee.type].nom}, ` : ""}${moment(s)}`));
                b.style.setProperty("--rangee", rangee);
                b.style.left = place(enHeures(s.heure_debut));
                b.style.width = `calc(${place(premiere + enHeures(s.heure_fin) - enHeures(s.heure_debut))} - 3px)`;
                b.setAttribute("aria-pressed", String(s === seance));
                b.addEventListener("click", () => { choix.seance = s; dessiner(".regle-journee [aria-pressed='true']"); });
                regle.append(b);
            });
            regle.style.setProperty("--rangees", finDeRangee.length);
            const actuel = maintenant();
            const h = actuel.getHours() + actuel.getMinutes() / 60;
            if (choix.jour === cleDuJour(actuel) && h >= premiere && h <= derniere) {
                const aiguille = el("span", "aiguille");
                aiguille.style.left = place(h);
                regle.append(aiguille);
            }
            return regle;
        };

        const dessinerEcheances = () => {
            zoneEcheances.hidden = !d.annonces.disponible;
            if (!d.annonces.disponible) return;
            const prochaines = A.aVenir(d.annonces.liste);
            zoneEcheances.replaceChildren(
                el("div", "partie-entete", el("h2", "titre-section", "À ne pas oublier"),
                    lien(adresse("infos.html", d.classe.slug), "", "Tout voir")),
                prochaines.length ? A.creerListe(prochaines.slice(0, 4), d.options)
                    : el("p", "message-chargement", "Rien de prévu pour ta classe."));
        };

        const ligneDocument = (depot, matiere) => {
            const date = el("time", "", new Date(depot.publie_le || depot.cree_le).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }));
            const m = matiere || d.matieres.find((x) => x.id === depot.matiere_id);
            return lien(adresse("espace-l2.html", d.classe.slug, m ? { matiere: m.slug } : {}), "ligne-recente",
                el("strong", "", depot.titre), ...(m && !matiere ? [el("span", "", nomDe(m.nom))] : []), date);
        };

        const dessinerCours = () => {
            const matiere = choix.seance && matiereDe(choix.seance);
            const duCours = matiere ? d.depots.filter((x) => x.matiere_id === matiere.id) : [];
            const documents = el("section", "", el("h2", "titre-section", duCours.length ? "Les documents de ce cours" : "Ajouté récemment"));
            const liste = duCours.length ? duCours.slice(0, 5) : d.depots.slice(0, 5);
            documents.append(liste.length ? el("div", "", ...liste.map((x) => ligneDocument(x, duCours.length ? matiere : null)))
                : el("p", "message-chargement", "Aucun document publié pour l'instant."));
            documents.append(lien(duCours.length ? adresse("espace-l2.html", d.classe.slug, { matiere: matiere.slug }) : adresse("espace-l2.html", d.classe.slug),
                "suite", duCours.length ? "Voir toute la matière" : "Voir toutes les matières"));

            const parties = [documents];
            if (d.assistant && d.assistant.matieres && d.assistant.matieres.length) {
                const connue = matiere && d.assistant.matieres.some((m) => m.slug === matiere.slug);
                const champ = el("input");
                champ.maxLength = 500;
                champ.required = true;
                champ.placeholder = "Explique-moi…";
                champ.setAttribute("aria-label", "Ta question");
                const envoyer = el("button", "", A.icone("fa-arrow-up"));
                envoyer.setAttribute("aria-label", "Envoyer");
                const form = el("form", "question-cours", champ, envoyer);
                form.addEventListener("submit", (e) => {
                    e.preventDefault();
                    if (!champ.value.trim()) return;
                    // La question passe par le stockage de l'onglet, jamais par l'adresse
                    try { sessionStorage.setItem("glhubQuestion", champ.value.trim()); } catch (_) { /* elle sera à retaper */ }
                    location.href = adresse("espace-l2.html", d.classe.slug, { assistant: 1, ...(connue && { matiere: matiere.slug }) });
                });
                const n = d.assistant.restantes;
                parties.push(el("section", "", el("h2", "titre-section", connue ? "Une question sur ce cours ?" : "Une question de cours ?"),
                    el("p", "message-chargement", `L'assistant répond à partir des cours et cite les pages.${typeof n === "number" ? ` Il te reste ${n} question${n > 1 ? "s" : ""} aujourd'hui.` : ""}`),
                    form));
            }
            zoneCours.classList.toggle("une-partie", parties.length === 1);
            zoneCours.replaceChildren(...parties);
        };

        const dessiner = (focus) => {
            dessinerBandeau();
            dessinerCours();
            const cible = focus && bandeau.querySelector(focus);
            if (cible) cible.focus({ preventScroll: true });
        };
        d.options.apres = dessinerEcheances;
        dessinerEcheances();
        dessiner();

        return {
            elements: [bandeau, zoneEcheances, zoneCours],
            avecAssistant: (assistant) => { d.assistant = assistant; dessinerCours(); }
        };
    };

    const bandeauSimple = (titre, texte) => el("div", "bandeau-journee",
        el("div", "titre-journee", el("div", "", el("h1", "", titre), el("p", "", texte))));

    const construire = async (session, estActuel) => {
        const classe = await window.GLClasse.trouver(session.user.id);
        if (!classe) {
            const { data } = await supabaseClient.from("profils").select("prenom").eq("user_id", session.user.id).maybeSingle();
            const prenom = (data && data.prenom) || (session.user.user_metadata || {}).given_name || "";
            return [bandeauSimple(prenom ? `Bonjour ${prenom}` : "Bonjour", "Choisis ta classe ci-dessous pour demander l'accès à ses cours.")];
        }

        const debut = lundiDe(new Date());
        const [seances, matieres, depots, annonces] = await Promise.all([
            supabaseClient.from("seances_l2")
                .select("date_seance, heure_debut, heure_fin, intitule, salle, statut")
                .eq("classe_id", classe.id).gte("date_seance", cleDuJour(debut)).lte("date_seance", cleDuJour(plusJours(debut, 27)))
                .order("date_seance", { ascending: true }).order("heure_debut", { ascending: true }),
            supabaseClient.from("matieres_classe").select("id, nom, slug, ordre").eq("classe_id", classe.id)
                .order("ordre", { ascending: true }).order("nom", { ascending: true }),
            supabaseClient.from("depots").select("id, titre, matiere_id, cree_le, publie_le")
                .eq("classe_id", classe.id).eq("statut", "publie").order("publie_le", { ascending: false }),
            A.charger(classe.id, session.user.id).catch((e) => {
                console.error("Annonces :", e);          // le reste de la journée s'affiche quand même
                return { liste: [], faites: new Set(), disponible: false };
            })
        ]);
        const erreur = seances.error || matieres.error || depots.error;
        if (erreur) throw erreur;
        // Sans date de publication, un document est classé à sa date de dépôt (Supabase le met en tête)
        const dateDe = (x) => new Date(x.publie_le || x.cree_le);
        depots.data.sort((a, b) => dateDe(b) - dateDe(a));

        const page = creerPage({
            classe, seances: seances.data, matieres: matieres.data, depots: depots.data, annonces, assistant: null,
            options: {
                faites: annonces.faites,
                matieres: new Map(matieres.data.map((m) => [m.id, m])),
                idUtilisateur: session.user.id,
                adresse: (m) => adresse("espace-l2.html", classe.slug, { matiere: m.slug })
            }
        });
        assistantMatieres(session, classe.slug).then((etat) => { if (etat && estActuel()) page.avecAssistant(etat); });
        return page.elements;
    };

    // ---------- Connexion / déconnexion ----------
    let utilisateurAffiche;

    const montrer = (connecte) => {
        document.documentElement.classList.remove("session-probable");
        visiteur.hidden = connecte;
        tableau.hidden = !connecte;
    };

    const actualiser = async (session) => {
        const id = session ? session.user.id : null;
        if (id === utilisateurAffiche) return;
        utilisateurAffiche = id;
        const estActuel = () => utilisateurAffiche === id;
        if (!session) { tableau.replaceChildren(); montrer(false); return; }

        tableau.replaceChildren(bandeauSimple("Ma journée", "Chargement…"));
        montrer(true);
        try {
            // Un jeton tout juste renouvelé peut être refusé une seconde par Supabase : second essai
            const elements = await construire(session, estActuel).catch(async (e) => {
                console.warn("Tableau de bord, second essai :", e);
                await new Promise((suite) => setTimeout(suite, 2000));
                return construire(session, estActuel);
            });
            if (estActuel()) tableau.replaceChildren(...elements);
        } catch (e) {
            console.error("Tableau de bord :", e);
            if (!estActuel()) return;
            const bandeau = bandeauSimple("Ma journée", "Impossible de charger ton espace. Vérifie ta connexion, puis réessaie.");
            const reessayer = A.bouton("bouton-mini-l2", "Réessayer");
            reessayer.addEventListener("click", () => { utilisateurAffiche = undefined; actualiser(session); });
            bandeau.querySelector(".titre-journee").append(reessayer);
            tableau.replaceChildren(bandeau);
        }
    };

    // Le client Supabase ne doit pas être rappelé depuis l'intérieur de cet écouteur : d'où le setTimeout.
    supabaseClient.auth.onAuthStateChange((_evenement, session) => setTimeout(() => actualiser(session), 0));

    // Application rouverte un autre jour sans avoir été fermée : on passe au nouveau jour
    let jourAffiche = cleDuJour(new Date());
    document.addEventListener("visibilitychange", async () => {
        const jour = cleDuJour(new Date());
        if (document.hidden || jour === jourAffiche) return;
        jourAffiche = jour;
        const { data } = await supabaseClient.auth.getSession();
        utilisateurAffiche = undefined;
        actualiser(data.session);
    });

    const boutonConnexion = document.querySelector("#boutonConnexionAccueil");
    if (boutonConnexion) boutonConnexion.addEventListener("click", () => window.ouvrirModaleAuth && window.ouvrirModaleAuth());
});

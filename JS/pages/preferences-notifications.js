// ========================================================
// PROFIL — « Ce qui me prévient »
// Une ligne par étudiant dans preferences_notifications (sans ligne : les valeurs par défaut).
// La base lit ces choix au moment d'envoyer. Le bloc reste caché tant que la table n'existe pas.
// ========================================================
document.addEventListener("DOMContentLoaded", async () => {

    const bloc = document.querySelector("#blocNotifications");
    const liste = document.querySelector("#listePreferences");
    const CHOIX = [
        ["devoirs", "Devoirs et TD à rendre", true],
        ["examens", "Dates d'examen", true],
        ["infos", "Informations de la classe", true],
        ["ressources", "Nouveaux documents", true],
        ["seances", "Changements d'emploi du temps", true],
        ["rappel_avant", "Rappels avant la date (une semaine, puis la veille à 18 h)", true],
        ["rappel_matin", "Rappel le matin même, à 7 h", false]
    ];

    const { data } = await supabaseClient.auth.getSession();
    if (!data.session) return;
    const idUtilisateur = data.session.user.id;

    const { data: ligne, error } = await supabaseClient.from("preferences_notifications")
        .select(CHOIX.map(([cle]) => cle).join(", ")).eq("user_id", idUtilisateur).maybeSingle();
    if (error) {
        if (!["PGRST205", "42P01"].includes(error.code)) console.error("Préférences :", error);
        return;
    }

    CHOIX.forEach(([cle, texte, defaut]) => {
        const etiquette = document.createElement("label");
        const interrupteur = document.createElement("input");
        interrupteur.type = "checkbox";
        interrupteur.setAttribute("role", "switch");
        interrupteur.checked = ligne ? ligne[cle] : defaut;
        interrupteur.addEventListener("change", async () => {
            interrupteur.disabled = true;
            const reponse = await supabaseClient.from("preferences_notifications")
                .upsert({ user_id: idUtilisateur, [cle]: interrupteur.checked });
            interrupteur.disabled = false;
            if (reponse.error) {
                console.error("Préférences :", reponse.error);
                interrupteur.checked = !interrupteur.checked;
                window.afficherToast("Impossible d'enregistrer. Réessaie dans un instant.");
                return;
            }
            window.afficherToast("Choix enregistré.");
        });
        const nom = document.createElement("span");
        nom.textContent = texte;
        etiquette.append(nom, interrupteur);
        liste.append(etiquette);
    });
    bloc.hidden = false;
});

// Page « Offre-moi un café » (don.html), réservée aux personnes acceptées dans une classe.
// Le numéro n'est ni dans la page ni dans ce fichier : la fonction SQL numero_don() le lit dans un
// coffre chiffré et ne le donne qu'aux membres et à l'administrateur. Il reste masqué à l'écran.
(() => {
    "use strict";

    const etat = document.querySelector("#etatDon");
    const bloc = document.querySelector("#blocNumero");
    let numero = null;

    const afficher = async (session) => {
        numero = null;
        bloc.hidden = true;
        if (!session) {
            etat.textContent = "Cette page est réservée aux étudiants acceptés dans une classe. Connecte-toi pour continuer.";
            return;
        }
        const { data, error } = await supabaseClient.rpc("numero_don");
        if (error) {
            console.error("Numéro de don :", error);
            etat.textContent = "La machine à café est en panne. Réessaie plus tard.";
            return;
        }
        if (!data) {
            etat.textContent = "Cette page est réservée aux étudiants acceptés dans une classe.";
            return;
        }
        numero = data.replace(/\D/g, "");
        document.querySelector("#numeroDon").textContent = `${numero.slice(0, 2)} ••• •• ${numero.slice(-2)}`;
        etat.textContent = "Wave ou Orange Money";
        bloc.hidden = false;
    };

    // Le numéro est déjà là au moment du clic : Safari refuse une copie faite après une attente
    document.querySelector("#copierNumero").addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(numero);
            etat.textContent = "Numéro copié. Le café chauffe !";
        } catch (_) {
            etat.textContent = `La copie n'a pas marché. Écris le numéro : ${numero}`;     // navigateur ancien ou accès refusé
        }
    });

    let dernier;
    supabaseClient.auth.onAuthStateChange((evenement, session) => {
        const id = session ? session.user.id : null;
        if (id === dernier) return;            // simple renouvellement de la session
        dernier = id;
        setTimeout(() => afficher(session), 0);
    });
})();

// ========================================================
// CLÉS D'IA PERSONNELLES - GL HUB
//
// Facultatif : l'étudiant peut ajouter la clé de zéro à sept IA (profil.html#cles-ia).
// Les clés restent dans ce navigateur, une liste par compte. Elles sont envoyées au serveur
// seulement avec une question, qui ne les enregistre pas. Elles restent après la déconnexion ;
// l'étudiant les supprime dans son profil, et la suppression du compte les efface (profil.js).
// etapes : le guide affiché dans le profil, relu sur les pages officielles le 31 décembre 2026.
// Même ordre que fournisseurs.ts (serveur) : les gratuites d'abord, puis les payantes.
// ========================================================
window.GLClesIA = (() => {
    const PREFIXE = "glhubClesIA:";
    const IA = [
        { id: "groq", nom: "Groq", offre: "Offre gratuite", texte: "La plus simple pour commencer : même modèle que l'assistant de GL HUB.", lien: "https://console.groq.com/keys", exemple: "gsk_…",
          etapes: [
              "Clique sur « Create API Key » et donne-lui un nom, par exemple GL HUB.",
              "Copie la clé tout de suite. Elle commence par gsk_. Aucune carte bancaire à ajouter."
          ] },
        { id: "cloudflare", nom: "Cloudflare", offre: "Offre gratuite", texte: "Il faut un jeton limité à Workers AI et ton identifiant de compte.", lien: "https://dash.cloudflare.com/?to=/:account/ai/workers-ai", exemple: "Ton jeton", compte: true,
          etapes: [
              "Clique sur « Use REST API ».",
              "Clique sur « Create a Workers AI API Token », puis « Create API Token » et « Copy API Token » : c'est ta clé.",
              "Reviens à « Get Account ID » et copie « Account ID » : c'est ton identifiant de compte."
          ] },
        { id: "openrouter", nom: "OpenRouter", offre: "Modèles gratuits", texte: "Choisit seul un modèle gratuit. Un achat de crédits peut être demandé. Réservé aux 18 ans et plus.", lien: "https://openrouter.ai/keys", exemple: "sk-or-…",
          etapes: [
              "Crée une clé, donne-lui un nom et choisis une petite limite de crédit.",
              "Copie la clé tout de suite : elle n'est affichée qu'une fois. Elle commence par sk-or-v1-."
          ] },
        { id: "gemini", nom: "Google Gemini", offre: "Offre gratuite", texte: "Réservé aux 18 ans et plus. Avec l'offre gratuite, Google peut lire et utiliser tes questions.", lien: "https://aistudio.google.com/apikey", exemple: "AIza…",
          etapes: [
              "Accepte les conditions si tu es d'accord. Google crée souvent une première clé tout seul ; sinon, clique sur « Create API key ».",
              "Copie la clé. N'active pas la facturation, pour rester sur l'offre gratuite."
          ] },
        { id: "mistral", nom: "Mistral AI", offre: "Payante", texte: "IA française. Chaque question est facturée sur ton compte Mistral.", lien: "https://console.mistral.ai/api-keys", exemple: "Ta clé Mistral",
          etapes: [
              "Vérifie que ton compte a accès à l'API : Mistral demande un moyen de paiement.",
              "Dans « API Keys », clique sur « New key », donne-lui un nom et une date de fin.",
              "Copie la clé tout de suite : elle n'est affichée qu'une fois."
          ] },
        { id: "deepseek", nom: "DeepSeek", offre: "Payante", texte: "Chaque question est facturée sur ton compte DeepSeek.", lien: "https://platform.deepseek.com/api_keys", exemple: "sk-…",
          etapes: [
              "Ajoute un peu de crédit à ton compte : les questions sont prises sur ce solde.",
              "Crée une clé, donne-lui un nom, puis copie-la tout de suite."
          ] },
        { id: "openai", nom: "OpenAI", offre: "Payante", texte: "Les modèles GPT. Chaque question est facturée sur ton compte OpenAI.", lien: "https://platform.openai.com/api-keys", exemple: "sk-…",
          etapes: [
              "Confirme ton numéro de téléphone : OpenAI le demande pour la première clé.",
              "Dans la facturation, achète du crédit (5 $ au minimum). Désactive « auto-reload », sinon le rachat est automatique.",
              "Crée une clé, donne-lui un nom, puis copie-la tout de suite : elle n'est affichée qu'une fois."
          ] }
    ];

    // Donne { groq: { cle }, cloudflare: { cle, compte } }
    const lire = (utilisateur) => {
        try {
            const cles = JSON.parse(localStorage.getItem(PREFIXE + utilisateur));
            return cles && typeof cles === "object" ? cles : {};
        } catch (_) {
            return {};
        }
    };
    // Donne false si le navigateur refuse d'enregistrer
    const ecrire = (utilisateur, cles) => {
        try {
            if (Object.keys(cles).length) localStorage.setItem(PREFIXE + utilisateur, JSON.stringify(cles));
            else localStorage.removeItem(PREFIXE + utilisateur);
            return true;
        } catch (_) {
            return false;
        }
    };
    const pourServeur = (utilisateur) => {
        const cles = lire(utilisateur);
        return IA.filter((ia) => cles[ia.id]).map((ia) => ({ ia: ia.id, ...cles[ia.id] }));
    };

    return Object.freeze({ IA, lire, ecrire, pourServeur });
})();

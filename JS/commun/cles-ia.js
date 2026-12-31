// ========================================================
// CLÉS D'IA PERSONNELLES - GL HUB
//
// Facultatif : l'étudiant peut ajouter la clé de zéro à sept IA (profil.html#cles-ia).
// Les clés restent dans ce navigateur, une liste par compte. Elles sont envoyées au serveur
// seulement avec une question, qui ne les enregistre pas. auth.js les efface à la déconnexion.
// Même ordre que fournisseurs.ts (serveur) : les gratuites d'abord, puis les payantes.
// ========================================================
window.GLClesIA = (() => {
    const PREFIXE = "glhubClesIA:";
    const IA = [
        { id: "groq", nom: "Groq", offre: "Offre gratuite", texte: "La plus simple pour commencer : même modèle que l'assistant de GL HUB.", lien: "https://console.groq.com/keys", exemple: "gsk_…" },
        { id: "cloudflare", nom: "Cloudflare", offre: "Offre gratuite", texte: "Il faut un jeton limité à Workers AI et ton identifiant de compte.", lien: "https://dash.cloudflare.com/profile/api-tokens", exemple: "Ton jeton", compte: true },
        { id: "openrouter", nom: "OpenRouter", offre: "Modèles gratuits", texte: "Choisit seul un modèle gratuit. Un achat de crédits peut être demandé. Réservé aux 18 ans et plus.", lien: "https://openrouter.ai/keys", exemple: "sk-or-…" },
        { id: "gemini", nom: "Google Gemini", offre: "Offre gratuite", texte: "Réservé aux 18 ans et plus. Avec l'offre gratuite, Google peut lire et utiliser tes questions.", lien: "https://aistudio.google.com/apikey", exemple: "AIza…" },
        { id: "mistral", nom: "Mistral AI", offre: "Payante", texte: "IA française. Chaque question est facturée sur ton compte Mistral.", lien: "https://console.mistral.ai/api-keys", exemple: "Ta clé Mistral" },
        { id: "deepseek", nom: "DeepSeek", offre: "Payante", texte: "Chaque question est facturée sur ton compte DeepSeek.", lien: "https://platform.deepseek.com/api_keys", exemple: "sk-…" },
        { id: "openai", nom: "OpenAI", offre: "Payante", texte: "Les modèles GPT. Chaque question est facturée sur ton compte OpenAI.", lien: "https://platform.openai.com/api-keys", exemple: "sk-…" }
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

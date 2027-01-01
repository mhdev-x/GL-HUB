// ========================================================
// LECTURE DES DOCUMENTS PAR L'ASSISTANT (responsable-l2, admin-l2)
//
// L'assistant ne lit pas les fichiers : il cherche dans leur texte, rangé page par page en base.
// Ici, le navigateur extrait ce texte au moment du dépôt, puis l'envoie à la fonction SQL
// ia_importer, qui vérifie le droit (admin ou responsable de la classe) et refuse les corrigés.
//
// Formats lus : PDF, Word (docx), PowerPoint (pptx), texte et code. Un scan n'a pas de texte.
// Tant que les fonctions SQL ne sont pas installées, rien ne s'affiche.
// ========================================================
window.LectureAssistant = (() => {
    "use strict";

    const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/";
    const TEXTE = ["txt", "md", "c", "h", "cpp", "java", "py", "js", "css", "sql", "php", "sh"];
    const LISIBLES = ["pdf", "docx", "pptx", ...TEXTE];
    const PAGES_MAX = 400;
    const PAGE_LONGUE = 6000;      // au-delà, l'assistant n'aurait plus de place pour d'autres extraits
    const PAGE_COUPEE = 2500;      // taille des « pages » d'un document qui n'en a pas

    const RAISONS = {
        corrige: "Ce document ressemble à un corrigé : l'assistant ne le lit pas, pour ne pas donner les solutions.",
        vide: "L'assistant n'a trouvé aucun texte dans ce document. C'est sans doute un scan ou des photos.",
        format: "L'assistant ne sait pas lire ce format.",
        long: `Ce document dépasse ${PAGES_MAX} pages : l'assistant ne peut pas le lire.`,
        echec: "L'assistant n'a pas pu lire ce document. Réessaie avec le bouton « Faire lire »."
    };

    // ---------- Nettoyage ----------
    const PERSONNEL = /[\w.+-]+@[\w-]+\.[\w.]+|(?<!\d)(?:(?:\+|00)221[ .-]?)?(?:7[05678]|33)(?:[ .-]?\d{3})(?:[ .-]?\d{2}){2}(?!\d)/g;

    const nettoyer = (pages) => {
        const lignes = pages.map(p => p.normalize("NFC")
            .replace(/[\u00a0\u202f]/g, " ").replace(/ﬀ/g, "ff").replace(/ﬁ/g, "fi").replace(/ﬂ/g, "fl").replace(/ﬃ/g, "ffi").replace(/ﬄ/g, "ffl")
            .replace(/[\u0000-\u0008\u000b-\u001f\u200b\ufffc\ue000-\uf8ff]/g, "")
            .replace(PERSONNEL, "").split("\n").map(l => l.trimEnd()));
        // En-têtes et pieds de page : une ligne présente sur la plupart des pages n'apprend rien
        const vues = new Map();
        lignes.forEach(p => new Set(p.map(l => l.trim())).forEach(l => vues.set(l, (vues.get(l) || 0) + 1)));
        const repetee = (l) => pages.length >= 4 && l.length > 4 && vues.get(l) >= 0.6 * pages.length
            && !/^(exercices?|solution ?:?|d[ée]but|fin)$/i.test(l);
        return lignes.map(p => p.filter(l => !repetee(l.trim()) && !/^\s*(page )?\d+ ?(\/|sur) ?\d+\s*$/i.test(l))
            .join("\n").replace(/\n{2,}/g, "\n").trim());
    };

    // Document sans pages : on coupe entre deux lignes
    const couper = (texte) => {
        const pages = [""];
        for (const ligne of texte.split("\n")) {
            if (pages.at(-1) && pages.at(-1).length + ligne.length > PAGE_COUPEE) pages.push("");
            pages[pages.length - 1] += (pages.at(-1) ? "\n" : "") + ligne;
        }
        return pages;
    };

    // ---------- PDF ----------
    const lirePdf = async (donnees) => {
        // Le second fichier se déclare lui-même à pdf.js, qui travaille alors dans la page :
        // la règle de sécurité du site (vercel.json) refuse un worker venu d'ailleurs.
        const [pdfjs] = await Promise.all([import(`${PDFJS}pdf.min.mjs`), import(`${PDFJS}pdf.worker.min.mjs`)]);
        const tache = pdfjs.getDocument({ data: donnees, isEvalSupported: false, disableFontFace: true, verbosity: 0 });
        try {
            const pdf = await tache.promise;
            if (pdf.numPages > PAGES_MAX) return null;
            const pages = [];
            for (let n = 1; n <= pdf.numPages; n++) {
                const page = await pdf.getPage(n);
                const { items } = await page.getTextContent();
                pages.push(items.map(i => (i.str || "") + (i.hasEOL ? "\n" : "")).join(""));
                page.cleanup();
            }
            return pages;
        } finally {
            tache.destroy();
        }
    };

    // ---------- Word et PowerPoint : des archives zip qui contiennent du XML ----------
    const ouvrirZip = (donnees) => {
        const vue = new DataView(donnees.buffer, donnees.byteOffset, donnees.byteLength);
        let fin = donnees.length - 22;
        while (fin >= 0 && vue.getUint32(fin, true) !== 0x06054b50) fin--;
        if (fin < 0) throw new Error("archive illisible");
        const fichiers = new Map();
        let p = vue.getUint32(fin + 16, true);
        for (let n = vue.getUint16(fin + 10, true); n > 0; n--) {
            const nom = vue.getUint16(p + 28, true);
            fichiers.set(new TextDecoder().decode(donnees.subarray(p + 46, p + 46 + nom)), {
                methode: vue.getUint16(p + 10, true), taille: vue.getUint32(p + 20, true), debut: vue.getUint32(p + 42, true)
            });
            p += 46 + nom + vue.getUint16(p + 30, true) + vue.getUint16(p + 32, true);
        }
        return {
            noms: [...fichiers.keys()],
            xml: async (chemin) => {
                const f = fichiers.get(chemin);
                if (!f) return null;
                const debut = f.debut + 30 + vue.getUint16(f.debut + 26, true) + vue.getUint16(f.debut + 28, true);
                let contenu = new Blob([donnees.subarray(debut, debut + f.taille)]).stream();
                if (f.methode === 8) contenu = contenu.pipeThrough(new DecompressionStream("deflate-raw"));
                return new DOMParser().parseFromString(await new Response(contenu).text(), "application/xml");
            }
        };
    };

    const lireWord = async (donnees) => {
        const doc = await ouvrirZip(donnees).xml("word/document.xml");
        if (!doc) throw new Error("document Word illisible");
        const pages = [""];
        const ecrire = (t) => { pages[pages.length - 1] += t; };
        const parcourir = (noeud) => {
            for (const n of noeud.children) {
                switch (n.localName) {
                    case "t": ecrire(n.textContent); break;
                    case "tab": if (n.parentNode.localName === "r") ecrire(" "); break;
                    case "br": if (n.getAttribute("w:type") === "page") pages.push(""); else ecrire("\n"); break;
                    case "lastRenderedPageBreak": if (pages.at(-1).trim()) pages.push(""); break;
                    case "p": parcourir(n); ecrire(n.parentNode.localName === "tc" ? " " : "\n"); break;
                    case "tc": parcourir(n); ecrire("| "); break;
                    case "tr": parcourir(n); ecrire("\n"); break;
                    case "Fallback": case "instrText": case "delText": break;     // double d'un dessin, code de champ, texte supprimé
                    default: parcourir(n);
                }
            }
        };
        parcourir(doc.documentElement);
        return pages.length > 1 && pages.every(p => p.length <= PAGE_LONGUE) ? pages : couper(pages.join("\n"));
    };

    const lirePowerPoint = async (donnees) => {
        const zip = ouvrirZip(donnees);
        const [plan, liens] = await Promise.all([zip.xml("ppt/presentation.xml"), zip.xml("ppt/_rels/presentation.xml.rels")]);
        if (!plan || !liens) throw new Error("présentation illisible");
        const cibles = new Map([...liens.getElementsByTagName("Relationship")].map(l => [l.getAttribute("Id"), l.getAttribute("Target")]));
        // Seules les diapositives : les notes du professeur donnent parfois les réponses
        const chemins = [...plan.getElementsByTagNameNS("*", "sldId")].map(s => cibles.get(s.getAttribute("r:id"))).filter(Boolean)
            .map(c => c.startsWith("/") ? c.slice(1) : `ppt/${c}`);
        return Promise.all(chemins.map(async (c) => {
            const diapo = await zip.xml(c);
            return diapo ? [...diapo.getElementsByTagNameNS("*", "p")].filter(p => p.namespaceURI.endsWith("/main") && p.parentNode.localName === "txBody")
                .map(p => [...p.getElementsByTagNameNS("*", "t")].map(t => t.textContent).join("")).join("\n") : "";
        }));
    };

    const lireTexte = (donnees) => {
        let texte;
        try { texte = new TextDecoder("utf-8", { fatal: true }).decode(donnees); }
        catch (_) { texte = new TextDecoder("windows-1252").decode(donnees); }
        return couper(texte.replace(/\r\n?/g, "\n"));
    };

    // Texte du fichier, page par page ; null s'il y a trop de pages
    const lire = async (fichier, extension) => {
        const donnees = new Uint8Array(await fichier.arrayBuffer());
        const pages = extension === "pdf" ? await lirePdf(donnees)
            : extension === "docx" ? await lireWord(donnees)
            : extension === "pptx" ? await lirePowerPoint(donnees)
            : lireTexte(donnees);
        if (!pages || pages.length > PAGES_MAX) return null;
        return nettoyer(pages).map(p => p.slice(0, PAGE_LONGUE));
    };

    const estLisible = (depot) => depot.categorie === "lien" || LISIBLES.includes(depot.type_fichier);

    // ---------- Envoi à la base ----------
    // fichier : celui qu'on vient de déposer ; absent pour un document déjà en ligne, ou un lien.
    // Donne { lu: true, pages } ou { lu: false, raison }.
    const importer = async (depot, fichier) => {
        if (!estLisible(depot)) return { lu: false, raison: "format" };
        try {
            let pages = [];
            if (depot.categorie !== "lien") {
                if (!fichier) {
                    const resultat = await window.L2Outils.recupererFichier(depot.id);
                    if (!resultat.blob) throw new Error(resultat.erreur);
                    fichier = resultat.blob;
                }
                pages = await lire(fichier, depot.type_fichier);
                if (!pages) return { lu: false, raison: "long" };
            }
            const { data, error } = await supabaseClient.rpc("ia_importer", { p_depot: depot.id, p_pages: pages });
            if (error) throw error;
            return data;
        } catch (erreur) {
            console.error("Lecture par l'assistant :", erreur);
            return { lu: false, raison: "echec" };
        }
    };

    const phrase = (r) => r.lu ? "L'assistant a lu ce document : il peut répondre dessus." : (RAISONS[r.raison] || RAISONS.echec);

    // Documents déjà lus : Map id → nombre de pages. null si la base n'est pas prête.
    const charger = async (classeId) => {
        const { data, error } = await supabaseClient.rpc("ia_lectures", { p_classe: classeId });
        return error || !Array.isArray(data) ? null : new Map(data.map(l => [l.depot_id, l.pages]));
    };

    // Sous le titre d'un document : « Lu par l'assistant » ou non, et le bouton « Faire lire »
    const completer = (depot, lectures, infos, actions, classeBouton, notifier) => {
        if (!lectures) return;
        const etat = document.createElement("p");
        const ecrire = (pages) => {
            etat.textContent = !pages ? `Pas lu par l'assistant${estLisible(depot) ? "" : " : format non pris en charge"}`
                : depot.categorie === "lien" ? "Connu de l'assistant (titre seulement)"
                : `Lu par l'assistant (${pages} page${pages > 1 ? "s" : ""})`;
        };
        ecrire(lectures.get(depot.id));
        infos.append(etat);
        if (lectures.get(depot.id) || !estLisible(depot)) return;

        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = classeBouton;
        const icone = document.createElement("i");
        icone.className = "fa-solid fa-robot";
        bouton.append(icone, "Faire lire");
        bouton.addEventListener("click", async () => {
            bouton.disabled = true;
            etat.textContent = "L'assistant lit le document…";
            const resultat = await importer(depot);
            ecrire(resultat.pages);
            notifier(phrase(resultat), resultat.lu ? "succes" : "erreur");
            if (resultat.lu) bouton.remove(); else bouton.disabled = false;
        });
        actions.prepend(bouton);
    };

    return Object.freeze({ lire, importer, phrase, charger, completer });
})();

# Nailsmith

Saisissez votre parcours une seule fois, puis forgez un CV A4 ciblé pour chaque offre, en français ou en anglais.

- **Inventaire** : la base de données maître, seul endroit où l'on édite le contenu.
- **Atelier de Forge** : choix du template et de la langue, offre ciblée, cases à cocher, aperçu en direct et export PDF.

## Démarrer

Node.js 22.13 ou plus récent.

```bash
npm install && npm --prefix server install
npm run dev:all    # front http://localhost:5173 + API http://localhost:3002 (macOS, Linux)
npm run dev        # front seul
npm test           # tests unitaires du front
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + build de production dans dist/
```

Pour un PDF fidèle, laissez les marges sur « Par défaut » dans la boîte d'impression et décochez les en-têtes et pieds de page si votre navigateur les ajoute.

## Backend (`server/`)

Hono, SQLite natif (`node:sqlite`) et Zod. Le serveur importe directement les contrats de `src/schemas/` et le moteur local de `src/api/` : rien n'est dupliqué.

```bash
cd server
cp .env.example .env    # facultatif : clés Gemini et Groq
npm run dev             # compile puis démarre ; à relancer après une modification
npm run dev -- --seed   # idem, avec les données de démonstration si la base est vide
npm test
npm run build && npm start
```

- **Inventaire** : `server/data/nailsmith.db`. La base démarre vide et répond `404` jusqu'au premier « Enregistrer ». C'est voulu : le front adopte tout inventaire renvoyé par le serveur, donc un remplissage automatique effacerait celui du navigateur. `--seed` a cet effet : exportez d'abord votre inventaire si vous y tenez.
- **Forge** : Gemini (`gemini-3.5-flash-lite`), puis Groq (`openai/gpt-oss-120b`) en cas d'erreur ou après 15 s, puis mots-clés et dictionnaire. Une réponse mal formée est redemandée une fois. Sans clé, seul le dernier moteur sert.
- **Anti-hallucination** : le prompt impose l'Inventaire comme seule source. Le serveur écarte ensuite toute phrase contenant un chiffre absent de l'original, ou une technologie citée par l'offre mais absente de l'Inventaire. Ce filtre ne voit pas tout : relisez le CV avant de l'envoyer.
- **Confidentialité** : avec une clé, l'offre et le contenu du CV (sans nom, coordonnées ni photo) partent chez Google ou Groq.
- **Accès** : écoute sur `127.0.0.1` uniquement, sans authentification. CORS limité à `http://localhost:5173`, donc `npm run preview` (port 4173) ne peut pas l'appeler. Corps limité à 256 Ko, 30 forges par tranche de 5 minutes.

## Mode autonome ou serveur

| | `VITE_API_URL` vide | `VITE_API_URL` défini |
|---|---|---|
| Inventaire | `localStorage` | `localStorage` + `GET/PUT /api/inventory` |
| Sélection | mots-clés de l'offre comparés à l'Inventaire | `POST /api/forge` |
| Traduction | dictionnaire intégré | `POST /api/forge` |

Copiez `.env.example` vers `.env` pour configurer l'URL (`npm run dev:all` utilise `http://localhost:3002` par défaut). Tout ce qui commence par `VITE_` est public : n'y mettez jamais de secret.

**Limite du mode autonome :** le dictionnaire couvre les titres de sections courants, les périodes, les langues et les données de démonstration. Vos propres phrases ne sont pas traduites : l'Atelier les liste et les laisse dans leur langue d'origine. Pour ajouter des paires, voir `src/api/translate.ts`.

## Endpoints

Les contrats font foi dans `src/schemas/`. Toute réponse non conforme est rejetée. Le serveur doit revalider ce qu'il reçoit.

### `GET /api/inventory`

`200` avec l'inventaire, ou `404` s'il n'existe pas encore. Délai maximal : 10 s.

```jsonc
{
  "personal": {
    "fullName": "Alexandre Martin", // requis
    "headline": "", "email": "", "phone": "", "location": "",
    "github": "",    // "" ou URL http(s) sur github.com
    "portfolio": "", // "" ou URL http(s)
    "photo": ""      // "" ou data:image/(jpeg|png|webp);base64,… (300 000 caractères max)
  },
  "sections": [
    {
      "id": "experience", // identifiants uniques dans tout l'inventaire
      "kind": "experience", // profile | experience | skills | education | languages
      "title": "Expériences & Projets",
      "items": [
        {
          "id": "sly",
          "title": "Sly — Veilleur d'opportunités", // projet, compétence, langue ou paragraphe de profil
          "subtitle": "", "period": "Octobre - Décembre 2024", "location": "", "stack": "TypeScript, Hono",
          "level": 3, // 1 à 5, utilisé par les langues
          "bullets": [{ "id": "sly-1", "text": "Agrégateur d'offres d'emploi" }]
        }
      ]
    }
  ]
}
```

Tous les champs sont obligatoires (chaîne vide si absents) et les clés inconnues sont refusées.

### `PUT /api/inventory`

Même corps que ci-dessus. Répond `200` avec l'inventaire enregistré. La dernière écriture l'emporte. Si l'envoi échoue, les données restent dans le navigateur et sont renvoyées au prochain chargement.

### `POST /api/forge`

Délai maximal : 60 s. Le nom, l'email, le téléphone, les liens et la photo ne sont jamais envoyés.

```jsonc
// Requête
{
  "headline": "Développeur Fullstack",
  "location": "Antananarivo",
  "sections": [/* comme dans l'inventaire */],
  "language": "en", // "fr" | "en"
  "offer": { "title": "Backend developer", "description": "…" }, // null : traduire seulement
  "selectedIds": ["sly", "sly-1"] // éléments et points cochés ; vide quand offer est null
}
// Réponse 200
{
  "selectedIds": ["sly", "sly-1"], // éléments ET points à garder ; ignoré quand offer est null
  "translations": { "Agrégateur d'offres d'emploi": "Aggregates job offers" }, // texte exact de l'inventaire → texte cible
  "pitch": "I build…" // accroche courte, pas encore affichée par le front ; vide quand offer est null
}
```

`translations` doit couvrir tous les textes, même non cochés : l'utilisateur peut les cocher ensuite sans nouvel appel.

Sans IA, les textes absents du dictionnaire manquent dans `translations` et l'Atelier les signale.

### `GET /api/sly-opportunities`

Offres non ignorées de [Sly](../sly), les mieux notées d'abord (100 max), lues en lecture seule dans `../sly/server/data/sly.db`. Le front ne l'utilise pas encore : `title` et `description` correspondent aux champs de l'offre ciblée. Sly ne conserve pas le texte complet des annonces, `description` se limite donc à l'organisation, au lieu, aux détails et aux raisons du score.

```jsonc
{
  "available": true, // false, avec items vide, si Sly est absent ou illisible
  "items": [{
    "id": "…", "title": "Full-Stack Developer", "organization": "…", "location": "Worldwide",
    "publishedAt": "2026-11-29T15:56:57.000Z", "details": ["contract"], "score": 64, "reasons": ["…"],
    "url": "https://…", // "" si le lien n'est pas http(s)
    "description": "…"
  }]
}
```

Les erreurs répondent `{ "error": "message" }` : `400` corps invalide, `403` origine ou hôte refusé, `413` corps trop lourd, `429` trop de forges.

## Sécurité

- Liens limités à `http:` et `https:`, aucun `dangerouslySetInnerHTML`, liens externes en `noopener noreferrer`.
- Données relues depuis `localStorage`, un fichier ou l'API toujours validées par Zod.
- CSP stricte dans `index.html`, assouplie uniquement par le serveur de dev pour Fast Refresh.
- **À faire au déploiement :** `X-Content-Type-Options: nosniff` et `X-Frame-Options: DENY` ne sont posés que par les serveurs Vite (`dev`, `preview`). Configurez-les aussi chez votre hébergeur : une balise `<meta>` ne peut pas les remplacer.

## Structure

```
src/schemas/     contrats Zod et types
src/store/       stores Zustand, données de démonstration, synchronisation
src/api/         client HTTP, moteur local, traduction
src/templates/   4 templates A4, styles d'impression, construction du CV
src/pages/       Inventaire et Atelier de Forge
src/components/  composants d'interface
server/src/db/       SQLite : inventaire et lecture de Sly
server/src/forge/    prompt, fournisseurs d'IA, contrôle des faits
server/src/security/ limitation de débit
```

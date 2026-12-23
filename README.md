# Nailsmith

Saisissez votre parcours une seule fois, puis forgez un CV A4 ciblé pour chaque offre, en français ou en anglais.

- **Inventaire** : la base de données maître, seul endroit où l'on édite le contenu.
- **Atelier de Forge** : choix du template et de la langue, offre ciblée, cases à cocher, aperçu en direct et export PDF.

## Démarrer

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # tests unitaires
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + build de production dans dist/
```

Pour un PDF fidèle, laissez les marges sur « Par défaut » dans la boîte d'impression et décochez les en-têtes et pieds de page si votre navigateur les ajoute.

## Mode autonome ou serveur

| | `VITE_API_URL` vide | `VITE_API_URL` défini |
|---|---|---|
| Inventaire | `localStorage` | `localStorage` + `GET/PUT /api/inventory` |
| Sélection | mots-clés de l'offre comparés à l'Inventaire | `POST /api/forge` |
| Traduction | dictionnaire intégré | `POST /api/forge` |

Copiez `.env.example` vers `.env` pour configurer l'URL. Tout ce qui commence par `VITE_` est public : n'y mettez jamais de secret.

**Limite du mode autonome :** le dictionnaire couvre les titres de sections courants, les périodes, les langues et les données de démonstration. Vos propres phrases ne sont pas traduites : l'Atelier les liste et les laisse dans leur langue d'origine. Pour ajouter des paires, voir `src/api/translate.ts`.

## Endpoints attendus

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
  "translations": { "Agrégateur d'offres d'emploi": "Aggregates job offers" } // texte exact de l'inventaire → texte cible
}
```

`translations` doit couvrir tous les textes, même non cochés : l'utilisateur peut les cocher ensuite sans nouvel appel.

Le serveur doit autoriser l'origine du front en CORS (`GET`, `PUT`, `POST`, en-tête `Content-Type`). L'authentification reste à définir : le client n'envoie aujourd'hui ni jeton ni cookie inter-origines.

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
```

# Nailsmith

Enter your background once, then forge a targeted A4 resume for each job offer, in French or English. The interface is in French.

![The Forge workshop: template, language and offer settings on the left, live A4 resume preview on the right](docs/screenshot.png)

- **Inventory** (*Inventaire*): the master database, and the only place where content is edited.
- **Forge workshop** (*Atelier de Forge*): pick a template and a language, target an offer, tick what to include, preview live and export to PDF.

## Part of the Hallownest Toolset

This project is part of a personal suite of focused developer and productivity tools inspired by characters from *Hollow Knight*:

- **[Sentinel](https://github.com/ItokianaRAKT/sentinel)** *(Hornet Sentinel)* — Semantic pre-commit guard and context recap CLI for Git repositories.
- **[Sly](https://github.com/ItokianaRAKT/sly)** *(The Great Nailsage)* — Daily opportunity hunter and AI-filtered tracker for remote jobs, internships, and grants.
- **Nailsmith** *(The Nailsmith)* — Bilingual tailored resume builder that selects your best projects and exports crisp A4 PDFs.
- **[Cornifer](https://github.com/ItokianaRAKT/cornifer)** *(The Cartographer)* — Read-only codebase cartographer with orthogonal dependency graphs and synchronized file tree inspection.

## Getting started

Requires Node.js 22.13 or later.

```bash
npm install && npm --prefix server install
npm run dev:all    # frontend http://localhost:5173 + API http://localhost:3002 (macOS, Linux)
npm run dev        # frontend only
npm test           # frontend unit tests
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + production build in dist/
```

For a faithful PDF, leave the margins on "Default" in the print dialog, and untick headers and footers if your browser adds them.

## Backend (`server/`)

Hono, native SQLite (`node:sqlite`) and Zod. The server imports the contracts from `src/schemas/` and the local engine from `src/api/` directly: nothing is duplicated.

```bash
cd server
cp .env.example .env    # optional: Gemini and Groq keys
npm run dev             # bundles then starts; run again after a change
npm run dev -- --seed   # same, with the demo data if the database is empty
npm test
npm run build && npm start
```

- **Inventory**: `server/data/nailsmith.db`. The database starts empty and answers `404` until the first save (*Enregistrer*). This is deliberate: the frontend adopts any inventory the server returns, so seeding automatically would erase the one in the browser. `--seed` has that effect: export your inventory first if you care about it.
- **Forge**: Gemini (`gemini-3.5-flash-lite`), then Groq (`openai/gpt-oss-120b`) on error or after 15 s, then keywords and dictionary. A malformed answer is requested once more. Without a key, only the last engine is used.
- **Anti-hallucination**: the prompt makes the Inventory the only source. The server then discards any sentence containing a number missing from the original, or a technology mentioned by the offer but missing from the Inventory. This filter does not catch everything: proofread the resume before sending it.
- **Privacy**: with a key, the offer and the resume content (without name, contact details or photo) are sent to Google or Groq.
- **Access**: listens on `127.0.0.1` only, without authentication. CORS is limited to `http://localhost:5173`, so `npm run preview` (port 4173) cannot call it. Bodies are limited to 256 KB, and forges to 30 per 5 minutes.

## Standalone or server mode

| | `VITE_API_URL` empty | `VITE_API_URL` set |
|---|---|---|
| Inventory | `localStorage` | `localStorage` + `GET/PUT /api/inventory` |
| Selection | offer keywords matched against the Inventory | `POST /api/forge` |
| Translation | built-in dictionary | `POST /api/forge` |

Copy `.env.example` to `.env` to configure the URL (`npm run dev:all` defaults to `http://localhost:3002`). Everything prefixed with `VITE_` is public: never put a secret there.

**Standalone mode limit:** the dictionary covers common section titles, periods, languages and the demo data. Your own sentences are not translated: the workshop lists them and leaves them in their original language. To add pairs, see `src/api/translate.ts`.

## Endpoints

The contracts in `src/schemas/` are authoritative. Any response that does not match is rejected. The server must revalidate what it receives.

### `GET /api/inventory`

`200` with the inventory, or `404` if there is none yet. Timeout: 10 s.

```jsonc
{
  "personal": {
    "fullName": "Alexandre Martin", // required
    "headline": "", "email": "", "phone": "", "location": "",
    "github": "",    // "" or an http(s) URL on github.com
    "portfolio": "", // "" or an http(s) URL
    "photo": ""      // "" or data:image/(jpeg|png|webp);base64,… (300,000 characters max)
  },
  "sections": [
    {
      "id": "experience", // ids are unique across the whole inventory
      "kind": "experience", // profile | experience | skills | education | languages
      "title": "Expériences & Projets",
      "items": [
        {
          "id": "sly",
          "title": "Sly — Veilleur d'opportunités", // project, skill, language or profile paragraph
          "subtitle": "", "period": "Octobre - Décembre 2024", "location": "", "stack": "TypeScript, Hono",
          "level": 3, // 1 to 5, used by languages
          "bullets": [{ "id": "sly-1", "text": "Agrégateur d'offres d'emploi" }]
        }
      ]
    }
  ]
}
```

Every field is required (empty string if absent) and unknown keys are refused.

### `PUT /api/inventory`

Same body as above. Answers `200` with the saved inventory. The last write wins. If the request fails, the data stays in the browser and is sent again on the next load.

### `POST /api/forge`

Timeout: 60 s. The name, email, phone, links and photo are never sent.

```jsonc
// Request
{
  "headline": "Développeur Fullstack",
  "location": "Antananarivo",
  "sections": [/* as in the inventory */],
  "language": "en", // "fr" | "en"
  "offer": { "title": "Backend developer", "description": "…" }, // null: translate only
  "selectedIds": ["sly", "sly-1"] // ticked items and bullets; empty when offer is null
}
// 200 response
{
  "selectedIds": ["sly", "sly-1"], // items AND bullets to keep; ignored when offer is null
  "translations": { "Agrégateur d'offres d'emploi": "Aggregates job offers" }, // exact inventory text → target text
  "pitch": "I build…" // short pitch, not displayed by the frontend yet; empty when offer is null
}
```

`translations` must cover every text, even unticked ones: the user can tick them later without a new call.

Without AI, texts missing from the dictionary are absent from `translations` and the workshop flags them.

Errors answer `{ "error": "message" }`: `400` invalid body, `403` origin or host refused, `413` body too large, `429` too many forges.

## Security

- Links limited to `http:` and `https:`, no `dangerouslySetInnerHTML`, external links use `noopener noreferrer`.
- Data read back from `localStorage`, a file or the API is always validated by Zod.
- Strict CSP in `index.html`, relaxed only by the dev server for Fast Refresh.
- **To do when deploying:** `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY` are only set by the Vite servers (`dev`, `preview`). Configure them at your host too: a `<meta>` tag cannot replace them.

## Structure

```
src/schemas/     Zod contracts and types
src/store/       Zustand stores, demo data, synchronization
src/api/         HTTP client, local engine, translation
src/templates/   4 A4 templates, print styles, resume building
src/pages/       Inventory and Forge workshop
src/components/  interface components
server/src/db/       SQLite: inventory
server/src/forge/    prompt, AI providers, fact checking
server/src/security/ rate limiting
```

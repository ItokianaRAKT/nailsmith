import type { Inventory, Item } from '../schemas/nailsmith.schema'

export const emptyItem = (): Item => ({
  id: crypto.randomUUID(),
  title: '',
  subtitle: '',
  period: '',
  location: '',
  stack: '',
  level: 3,
  bullets: [],
})

const item = (id: string, fields: Partial<Omit<Item, 'bullets'>>, bullets: string[] = []): Item => ({
  ...emptyItem(),
  ...fields,
  id,
  bullets: bullets.map((text, i) => ({ id: `${id}-${i + 1}`, text })),
})

const skills = ['TypeScript', 'Node.js', 'React', 'Hono', 'SQLite', 'PostgreSQL', 'Docker', 'Git', 'Python']

/** Demo data shown on first launch. */
export const seedInventory: Inventory = {
  personal: {
    fullName: 'Alexandre Martin',
    headline: 'Développeur Fullstack TypeScript / Node.js',
    email: 'alexandre@example.com',
    phone: '+33 6 39 98 00 00',
    location: 'Antananarivo / Full Remote',
    github: 'https://github.com/alexandre-exemple',
    portfolio: 'https://alexandre.example.com/',
    photo: '',
  },
  sections: [
    {
      id: 'profile',
      kind: 'profile',
      title: 'Profil',
      items: [
        item('profile-1', {
          title:
            "Développeur fullstack spécialisé en TypeScript et Node.js. J'aime construire des outils fiables, sécurisés et utiles au quotidien, de l'architecture d'API à l'interface.",
        }),
      ],
    },
    {
      id: 'experience',
      kind: 'experience',
      title: 'Expériences & Projets',
      items: [
        item(
          'sentinel',
          {
            title: 'Sentinel — Garde-fou Git IA',
            period: 'Janvier - Mai 2024',
            stack: 'TypeScript, Node.js, Local LLM, Git hooks, Bash',
          },
          [
            'Analyse automatique de commits et blocage des secrets en pré-commit',
            'Modèles locaux et détection heuristique avancée sans cloud',
          ],
        ),
        item(
          'sly',
          {
            title: "Sly — Veilleur d'opportunités",
            period: 'Octobre - Décembre 2024',
            stack: 'TypeScript, Hono, SQLite, Cheerio, Node.js, RSS',
          },
          [
            "Agrégateur et scoring d'offres d'emploi multi-sources avec protection anti-SSRF",
            'Filtres sémantiques et analyse par LLM avec fallback local',
          ],
        ),
        item(
          'tunely',
          { title: 'Tunely — App collaborative', period: '2023', stack: 'React, WebSocket, Node.js' },
          ["Écoute musicale synchronisée entre plusieurs participants", "File d'attente partagée avec votes en temps réel"],
        ),
      ],
    },
    {
      id: 'skills',
      kind: 'skills',
      title: 'Compétences',
      items: skills.map((title) => item(`skill-${title.toLowerCase()}`, { title })),
    },
    {
      id: 'education',
      kind: 'education',
      title: 'Formation',
      items: [
        item('licence', {
          title: 'Licence Informatique',
          subtitle: "Université d'Antananarivo",
          period: '2018 - 2021',
        }),
      ],
    },
    {
      id: 'languages',
      kind: 'languages',
      title: 'Langues',
      items: [item('lang-fr', { title: 'Français', level: 5 }), item('lang-en', { title: 'Anglais', level: 4 })],
    },
  ],
}

import type { Language } from '../schemas/forge.schema'

/** Offline translation memory: [French, English]. */
const MEMORY: [string, string][] = [
  // Section titles
  ['Profil', 'Profile'],
  ['À propos', 'About'],
  ['Résumé', 'Summary'],
  ['Expériences & Projets', 'Experience & Projects'],
  ['Expérience', 'Experience'],
  ['Expériences', 'Experience'],
  ['Expérience professionnelle', 'Professional Experience'],
  ['Expériences professionnelles', 'Professional Experience'],
  ['Projets', 'Projects'],
  ['Projets personnels', 'Personal Projects'],
  ['Compétences', 'Skills'],
  ['Compétences techniques', 'Technical Skills'],
  ['Formation', 'Education'],
  ['Formations', 'Education'],
  ['Langues', 'Languages'],
  ['Certifications', 'Certifications'],
  ['Récompenses', 'Awards'],
  ['Bénévolat', 'Volunteering'],
  ["Centres d'intérêt", 'Interests'],
  ['Loisirs', 'Interests'],
  // Languages
  ['Français', 'French'],
  ['Anglais', 'English'],
  ['Espagnol', 'Spanish'],
  ['Allemand', 'German'],
  ['Italien', 'Italian'],
  ['Portugais', 'Portuguese'],
  ['Malgache', 'Malagasy'],
  ['Arabe', 'Arabic'],
  ['Chinois', 'Chinese'],
  // Common job titles, skills and degrees
  ['Développeur Fullstack', 'Full-Stack Developer'],
  ['Développeur Fullstack TypeScript / Node.js', 'Full-Stack TypeScript / Node.js Developer'],
  ['Développeur Frontend', 'Front-End Developer'],
  ['Développeur Backend', 'Back-End Developer'],
  ['Développeur Web', 'Web Developer'],
  ['Ingénieur logiciel', 'Software Engineer'],
  ['Licence Informatique', "Bachelor's Degree in Computer Science"],
  ['Master Informatique', "Master's Degree in Computer Science"],
  ["Université d'Antananarivo", 'University of Antananarivo'],
  ['Travail en équipe', 'Teamwork'],
  ['Gestion de projet', 'Project Management'],
  ['Télétravail', 'Remote'],
  // Demo inventory
  [
    "Développeur fullstack spécialisé en TypeScript et Node.js. J'aime construire des outils fiables, sécurisés et utiles au quotidien, de l'architecture d'API à l'interface.",
    'Full-stack developer specializing in TypeScript and Node.js. I enjoy building reliable, secure tools that people use every day, from API architecture to the interface.',
  ],
  ['Sentinel — Garde-fou Git IA', 'Sentinel — AI Git Guardrail'],
  [
    'Analyse automatique de commits et blocage des secrets en pré-commit',
    'Automatically scans commits and blocks leaked secrets at pre-commit',
  ],
  [
    'Modèles locaux et détection heuristique avancée sans cloud',
    'Runs local models and advanced heuristic detection, with no cloud dependency',
  ],
  ["Sly — Veilleur d'opportunités", 'Sly — Job Opportunity Tracker'],
  [
    "Agrégateur et scoring d'offres d'emploi multi-sources avec protection anti-SSRF",
    'Aggregates and scores job offers from multiple sources, with SSRF protection',
  ],
  [
    'Filtres sémantiques et analyse par LLM avec fallback local',
    'Filters offers semantically and analyzes them with an LLM, with a local fallback',
  ],
  ['Tunely — App collaborative', 'Tunely — Collaborative Listening App'],
  ['Écoute musicale synchronisée entre plusieurs participants', 'Keeps music playback in sync across participants'],
  ["File d'attente partagée avec votes en temps réel", 'Shared queue with real-time voting'],
]

const CALENDAR: [string, string][] = [
  ['Janvier', 'January'],
  ['Février', 'February'],
  ['Mars', 'March'],
  ['Avril', 'April'],
  ['Mai', 'May'],
  ['Juin', 'June'],
  ['Juillet', 'July'],
  ['Août', 'August'],
  ['Septembre', 'September'],
  ['Octobre', 'October'],
  ['Novembre', 'November'],
  ['Décembre', 'December'],
  ['Présent', 'Present'],
  ["Aujourd'hui", 'Present'],
  ['Depuis', 'Since'],
]

const normalize = (text: string) => text.trim().replaceAll('’', "'").replace(/\s+/g, ' ').toLowerCase()

/** Both sides are keys, so text already in the target language resolves to itself. First entry wins. */
function index(pairs: [string, string][], language: Language): Map<string, string> {
  const map = new Map<string, string>()
  const add = (source: string, target: string) => {
    if (!map.has(normalize(source))) map.set(normalize(source), target)
  }
  for (const [fr, en] of pairs) language === 'fr' ? add(fr, fr) : add(en, en)
  for (const [fr, en] of pairs) language === 'fr' ? add(en, fr) : add(fr, en)
  return map
}

const memory = { fr: index(MEMORY, 'fr'), en: index(MEMORY, 'en') }
const calendar = { fr: index(CALENDAR, 'fr'), en: index(CALENDAR, 'en') }

/** Translates "Janvier - Mai 2024"; null as soon as one word is not a date word. */
function translatePeriod(text: string, language: Language): string | null {
  let known = true
  const result = text.replaceAll('’', "'").replace(/[\p{L}']+/gu, (word) => {
    const translated = calendar[language].get(normalize(word))
    known &&= translated !== undefined
    return translated ?? word
  })
  return known ? result : null
}

/** Offline translation, or null when the text is not in the built-in memory. */
export function translateText(text: string, language: Language): string | null {
  return memory[language].get(normalize(text)) ?? translatePeriod(text, language)
}

const FRENCH = /[àâçéèêëîïôûùœ]|\b(?:le|la|les|des|du|de|et|avec|pour|en|une?|sur|par|dans|au|aux)\b|\b[dljnsc]'/giu
const ENGLISH = /\b(?:the|and|with|for|of|to|in|an?|on|by|from|using)\b/gi

/** True when the text clearly reads as the other language. */
export function looksForeign(text: string, language: Language): boolean {
  const french = text.match(FRENCH)?.length ?? 0
  const english = text.match(ENGLISH)?.length ?? 0
  return language === 'en' ? french > english : english > french
}

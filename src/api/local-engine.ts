import type { ForgeRequest, ForgeResponse, Offer } from '../schemas/forge.schema'
import type { Inventory, Item, Section } from '../schemas/nailsmith.schema'
import { translateText } from './translate'

const STOPWORDS = new Set(
  `le la les un une des du de et ou en au aux avec pour par sur dans nous vous notre votre vos nos est sont qui que
  the an and or of to in on for with by from we you our your is are be as at it
  recherche recherchons cherche poste profil equipe mission experience ans developpeur developer engineer ingenieur
  fullstack full stack looking team role job work years`.split(/\s+/),
)

/** Lowercase, accent-free keywords; keeps tokens such as `node.js`, `c++` and `c#`. */
export function keywords(text: string): Set<string> {
  const words = text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .match(/[a-z0-9][a-z0-9+#]*(?:\.[a-z0-9]+)*/g)
  return new Set(
    (words ?? [])
      .filter((word) => word.length > 1 && !STOPWORDS.has(word))
      .map((word) => (word.length > 3 ? word.replace(/s$/, '') : word)),
  )
}

/** Compares in both languages, so an English offer matches a French inventory. */
function matches(texts: string[], offer: Set<string>): boolean {
  const own = keywords(texts.flatMap((t) => [t, translateText(t, 'en') ?? '', translateText(t, 'fr') ?? '']).join(' '))
  return [...offer].some((word) => own.has(word))
}

function selectItems(section: Section, offer: Set<string>): Item[] {
  if (section.kind !== 'experience' && section.kind !== 'skills') return section.items
  const matching = section.items.filter((item) =>
    matches([item.title, item.subtitle, item.stack, ...item.bullets.map((b) => b.text)], offer),
  )
  // A section with no match stays whole: an empty resume helps nobody.
  return matching.length ? matching : section.items
}

const MIN_BULLETS = 2

function selectBullets(item: Item, offer: Set<string>): string[] {
  const matching = item.bullets.filter((bullet) => matches([bullet.text], offer))
  return (matching.length >= MIN_BULLETS ? matching : item.bullets).map((bullet) => bullet.id)
}

function select(inventory: Inventory, offer: Offer): string[] {
  const words = keywords(`${offer.title} ${offer.description}`)
  return inventory.sections.flatMap((section) =>
    selectItems(section, words).flatMap((item) => [item.id, ...selectBullets(item, words)]),
  )
}

/**
 * Offline stand-in for `POST /api/forge`: keyword matching. Built-in translations
 * need no entry here, `buildCv` already falls back to them.
 */
export function forgeLocally({ inventory, offer, selectedIds }: ForgeRequest): ForgeResponse {
  return { selectedIds: offer ? select(inventory, offer) : selectedIds, translations: {} }
}

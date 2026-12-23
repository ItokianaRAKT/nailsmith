import { looksForeign, translateText } from '../api/translate'
import type { Language } from '../schemas/forge.schema'
import type { Inventory } from '../schemas/nailsmith.schema'

export interface Cv extends Inventory {
  language: Language
}

export const allIds = (inventory: Inventory): string[] =>
  inventory.sections.flatMap((s) => s.items.flatMap((i) => [i.id, ...i.bullets.map((b) => b.id)]))

/** Inventory → what the resume shows: ticked entries only, in the requested language. */
export function buildCv(
  inventory: Inventory,
  excludedIds: string[],
  language: Language,
  translations: Record<string, string> = {},
): { cv: Cv; untranslated: string[] } {
  const excluded = new Set(excludedIds)
  const untranslated = new Set<string>()

  const t = (text: string): string => {
    const translated = Object.hasOwn(translations, text) ? translations[text] : translateText(text, language)
    if (translated != null) return translated
    if (looksForeign(text, language)) untranslated.add(text)
    return text
  }

  const { personal } = inventory
  const cv: Cv = {
    language,
    personal: { ...personal, headline: t(personal.headline), location: t(personal.location) },
    sections: inventory.sections
      .map((section) => ({ ...section, items: section.items.filter((item) => !excluded.has(item.id)) }))
      .filter((section) => section.items.length > 0)
      .map((section) => ({
        ...section,
        title: t(section.title),
        items: section.items.map((item) => ({
          ...item,
          title: t(item.title),
          subtitle: t(item.subtitle),
          period: t(item.period),
          location: t(item.location),
          stack: t(item.stack),
          bullets: item.bullets.filter((b) => !excluded.has(b.id)).map((b) => ({ ...b, text: t(b.text) })),
        })),
      })),
  }
  return { cv, untranslated: [...untranslated] }
}

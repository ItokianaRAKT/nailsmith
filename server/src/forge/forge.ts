import { z } from 'zod'
import { forgeLocally } from '../../../src/api/local-engine'
import { looksForeign, translateText } from '../../../src/api/translate'
import { forgeResponseSchema, type ForgeRequest } from '../../../src/schemas/forge.schema'
import type { Section } from '../../../src/schemas/nailsmith.schema'
import { inventsFacts, wordsOf } from './facts'
import { answerJsonSchema, answerSchema, buildPrompt, SYSTEM_PROMPT, type Answer, type SourceText } from './prompt'
import type { Provider } from './providers'

const CALL_TIMEOUT_MS = 15_000

/** The frontend contract, plus a short pitch it currently ignores. */
export const forgeResultSchema = forgeResponseSchema.extend({ pitch: z.string().max(600) })
export type ForgeResult = z.infer<typeof forgeResultSchema>

/** Every distinct text of the resume. Only sentences may be reworded; names, titles and dates are translated. */
function collectTexts({ headline, location, sections }: ForgeRequest): SourceText[] {
  const texts = new Map<string, boolean>()
  const add = (text: string, adapt = false) => {
    if (text) texts.set(text, adapt)
  }
  add(headline)
  add(location)
  for (const section of sections) {
    add(section.title)
    for (const item of section.items) {
      add(item.title, section.kind === 'profile')
      for (const text of [item.subtitle, item.period, item.location, item.stack]) add(text)
      for (const bullet of item.bullets) add(bullet.text, true)
    }
  }
  return [...texts].map(([text, adapt], index) => ({ index, text, adapt }))
}

/** Same rules as the offline engine: only projects and skills are filtered, and no section or project ends up empty. */
function completeSelection(sections: Section[], ids: Set<string>): string[] {
  return sections.flatMap((section) => {
    const filtered = section.kind === 'experience' || section.kind === 'skills'
    const picked = section.items.filter((i) => !filtered || ids.has(i.id) || i.bullets.some((b) => ids.has(b.id)))
    return (picked.length ? picked : section.items).flatMap((item) => {
      const bullets = item.bullets.filter((b) => ids.has(b.id))
      return [item.id, ...(bullets.length ? bullets : item.bullets).map((b) => b.id)]
    })
  })
}

/** Works without any provider: keyword selection, built-in dictionary, template pitch. */
function forgeOffline(request: ForgeRequest, texts: SourceText[]): ForgeResult {
  const { offer, language, sections } = request
  const { selectedIds } = forgeLocally(request)
  // Texts missing from the dictionary are left out: the frontend lists them as untranslated.
  const translations = Object.fromEntries(
    texts.flatMap(({ text }) => {
      const translated = translateText(text, language)
      return translated === null ? [] : [[text, translated]]
    }),
  )
  if (!offer) return { selectedIds, translations, pitch: '' }

  const skills = sections
    .filter((section) => section.kind === 'skills')
    .flatMap((section) => section.items.filter((item) => selectedIds.includes(item.id)))
    .slice(0, 4)
    .map(({ title }) => (translations[title] ?? title).slice(0, 60))
    .join(', ')
  const pitch =
    language === 'fr'
      ? [offer.title ? `Votre offre « ${offer.title} » m'intéresse.` : "Votre offre m'intéresse.", skills && `Mes points d'appui : ${skills}.`]
      : [offer.title ? `I am interested in your "${offer.title}" position.` : 'I am interested in your offer.', skills && `What I bring: ${skills}.`]
  return { selectedIds, translations, pitch: pitch.filter(Boolean).join(' ') }
}

class InvalidAnswerError extends Error {}

async function ask(provider: Provider, prompt: string, signal: AbortSignal): Promise<Answer> {
  const response = await fetch(provider.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...provider.headers },
    body: JSON.stringify(provider.body(SYSTEM_PROMPT, prompt, answerJsonSchema)),
    signal: AbortSignal.any([signal, AbortSignal.timeout(CALL_TIMEOUT_MS)]),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const text = await response.text()
  try {
    return answerSchema.parse(JSON.parse(provider.reply.parse(JSON.parse(text))))
  } catch (error) {
    throw new InvalidAnswerError('invalid answer', { cause: error })
  }
}

/** First valid answer, or null. An unreachable provider is skipped at once; an invalid answer is retried. */
async function askProviders(providers: Provider[], prompt: string, signal: AbortSignal): Promise<Answer | null> {
  // One retry overall: at most 3 calls of 15 s, within the 60 s the frontend waits.
  let retries = 1
  for (const provider of providers) {
    for (let retry = true; retry && !signal.aborted; ) {
      retry = false
      try {
        return await ask(provider, prompt, signal)
      } catch (error) {
        if (!signal.aborted) console.warn(`Forge with ${provider.name} failed: ${String(error)}`)
        if (error instanceof InvalidAnswerError && retries > 0) {
          retries--
          retry = true
        }
      }
    }
  }
  return null
}

export async function forge(request: ForgeRequest, providers: Provider[], signal: AbortSignal): Promise<ForgeResult> {
  const texts = collectTexts(request)
  const offline = forgeOffline(request, texts)
  const { offer, language, sections } = request
  // Already in the right language and nothing to target: no reason to send the inventory to a provider.
  if (!offer && !texts.some(({ text }) => looksForeign(text, language))) return offline

  const answer = await askProviders(providers, buildPrompt(request, texts), signal)
  if (!answer) return offline

  const allText = texts.map(({ text }) => text).join('\n')
  const inventoryWords = wordsOf(allText)
  const offerWords = wordsOf(offer ? `${offer.title} ${offer.description}` : '')
  const translations = { ...offline.translations }
  for (const { index, text } of answer.texts) {
    const source = texts[index]?.text
    // A refused sentence keeps its dictionary translation, or its original wording.
    if (source && !inventsFacts(text, source, inventoryWords, offerWords)) translations[source] = text
  }
  if (!offer) return { ...offline, translations }

  // The pitch may name the position it applies for, nothing else from the offer.
  const pitchWords = new Set([...inventoryWords, ...wordsOf(offer.title)])
  const pitchIsSafe = answer.pitch && !inventsFacts(answer.pitch, `${allText}\n${offer.title}`, pitchWords, offerWords)
  return {
    selectedIds: completeSelection(sections, new Set(answer.selectedIds)),
    translations,
    pitch: pitchIsSafe ? answer.pitch : offline.pitch,
  }
}

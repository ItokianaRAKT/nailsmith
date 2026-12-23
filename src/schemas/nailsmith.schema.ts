import { z } from 'zod'

// Zod's JIT relies on `new Function`, which the CSP blocks.
z.config({ jitless: true })

const HTTP_PROTOCOLS = new Set(['http:', 'https:'])
const SCHEME = /^[a-z][a-z0-9+.-]*:/i

/** Returns a normalized http(s) URL, or null for anything else (javascript:, data:, file:, credentials…). */
export function toSafeUrl(value: string): string | null {
  const raw = value.trim()
  try {
    const url = new URL(SCHEME.test(raw) ? raw : `https://${raw}`)
    const safe =
      HTTP_PROTOCOLS.has(url.protocol) && url.hostname.includes('.') && !url.username && !url.password
    return safe ? url.href : null
  } catch {
    return null
  }
}

const text = (max: number) => z.string().trim().max(max, `${max} caractères maximum`)
const requiredText = (max: number) => text(max).min(1, 'Champ requis')

/** Optional link: empty, or a normalized http(s) URL. */
export const linkSchema = text(300).transform((value, ctx) => {
  if (value === '') return ''
  const url = toSafeUrl(value)
  if (url) return url
  ctx.addIssue({ code: 'custom', message: 'Lien invalide : seules les adresses http(s) sont acceptées' })
  return z.NEVER
})

const githubSchema = linkSchema.refine(
  (url) => url === '' || /^(www\.)?github\.com$/.test(new URL(url).hostname),
  'Le lien doit pointer vers github.com',
)

export const personalSchema = z.strictObject({
  fullName: requiredText(100),
  headline: text(150),
  email: z.union([z.literal(''), z.email('Email invalide')]),
  phone: z.string().trim().regex(/^$|^\+?[\d\s().-]{6,25}$/, 'Numéro de téléphone invalide'),
  location: text(100),
  github: githubSchema,
  portfolio: linkSchema,
  photo: z
    .string()
    .max(300_000, 'Photo trop lourde')
    .regex(/^$|^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, 'Photo invalide'),
})

const id = z.string().min(1).max(64)

export const bulletSchema = z.strictObject({ id, text: requiredText(500) })

/**
 * One shape for every section kind: `title` holds the project name, the skill,
 * the language or the profile paragraph; the other fields may stay empty.
 */
export const itemSchema = z.strictObject({
  id,
  title: requiredText(1500),
  subtitle: text(200),
  period: text(80),
  location: text(100),
  stack: text(300),
  level: z.int().min(1).max(5),
  bullets: z.array(bulletSchema).max(30),
})

export const sectionKindSchema = z.enum(['profile', 'experience', 'skills', 'education', 'languages'])

export const sectionSchema = z.strictObject({
  id,
  kind: sectionKindSchema,
  title: requiredText(80),
  items: z.array(itemSchema).max(100),
})

export const inventorySchema = z
  .strictObject({ personal: personalSchema, sections: z.array(sectionSchema).max(30) })
  .refine(({ sections }) => {
    const ids = sections.flatMap((s) => [s.id, ...s.items.flatMap((i) => [i.id, ...i.bullets.map((b) => b.id)])])
    return new Set(ids).size === ids.length
  }, 'Identifiants en double')

export type Personal = z.infer<typeof personalSchema>
export type Bullet = z.infer<typeof bulletSchema>
export type Item = z.infer<typeof itemSchema>
export type SectionKind = z.infer<typeof sectionKindSchema>
export type Section = z.infer<typeof sectionSchema>
export type Inventory = z.infer<typeof inventorySchema>

/** Validation messages keyed by dotted path, e.g. `sections.0.items.1.title`. */
export type FieldErrors = Record<string, string>

export function inventoryErrors(draft: Inventory): FieldErrors {
  const result = inventorySchema.safeParse(draft)
  if (result.success) return {}
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]))
}

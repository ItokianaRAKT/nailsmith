import { existsSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'
import { toSafeUrl } from '../../../src/schemas/nailsmith.schema'

const jsonList = z.string().transform((value) => z.array(z.string()).parse(JSON.parse(value)))

const rowSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    organization: z.string(),
    location: z.string(),
    published_at: z.string(),
    details: jsonList,
    score: z.number(),
    reasons: jsonList,
    url: z.string().transform((url) => toSafeUrl(url) ?? ''),
  })
  .transform(({ published_at, ...row }) => ({
    ...row,
    publishedAt: published_at,
    // Sly does not store the full text of an offer: this is all there is to target.
    description: [row.organization, row.location, ...row.details, ...row.reasons].filter(Boolean).join('\n'),
  }))

type SlyOpportunities = { available: boolean; items: z.infer<typeof rowSchema>[] }

/** Offers found by Sly, best first. Sly is optional: any problem reads as "not available". */
export function readSlyOpportunities(path: string): SlyOpportunities {
  if (!existsSync(path)) return { available: false, items: [] }
  let sql: DatabaseSync | undefined
  try {
    sql = new DatabaseSync(path, { readOnly: true })
    const rows = sql
      .prepare(
        `SELECT id, title, organization, location, published_at, details, score, reasons, url
         FROM opportunities WHERE ignored = 0 ORDER BY score DESC, published_at DESC LIMIT 100`,
      )
      .all()
    return { available: true, items: z.array(rowSchema).parse(rows) }
  } catch (error) {
    console.warn('Sly database unreadable:', String(error))
    return { available: false, items: [] }
  } finally {
    sql?.close()
  }
}

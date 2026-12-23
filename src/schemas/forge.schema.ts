import { z } from 'zod'
import { inventorySchema } from './nailsmith.schema'

export const languageSchema = z.enum(['fr', 'en'])
export type Language = z.infer<typeof languageSchema>

export const offerSchema = z
  .strictObject({
    title: z.string().trim().max(200, 'Titre : 200 caractères maximum'),
    description: z.string().trim().max(15_000, 'Description : 15 000 caractères maximum'),
  })
  .refine((offer) => offer.title || offer.description, "Renseignez le titre du poste ou la description de l'offre")
export type Offer = z.infer<typeof offerSchema>

/** Body of `POST /api/forge`. */
export const forgeRequestSchema = z.strictObject({
  inventory: inventorySchema,
  language: languageSchema,
  /** null: keep the current selection and only translate. */
  offer: offerSchema.nullable(),
  /** Item and bullet ids currently ticked. */
  selectedIds: z.array(z.string()),
})
export type ForgeRequest = z.infer<typeof forgeRequestSchema>

export const forgeResponseSchema = z.object({
  /** Item and bullet ids to show on the resume. */
  selectedIds: z.array(z.string()),
  /** Exact inventory text → text in the requested language. */
  translations: z.record(z.string(), z.string().max(3000)),
})
export type ForgeResponse = z.infer<typeof forgeResponseSchema>

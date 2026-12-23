import { z } from 'zod'

export const templateIdSchema = z.enum(['sobre', 'colonnes', 'editorial', 'elegant'])
export type TemplateId = z.infer<typeof templateIdSchema>

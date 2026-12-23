import { z } from 'zod'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { languageSchema, type ForgeResponse, type Language } from '../schemas/forge.schema'
import { allIds } from '../templates/build-cv'
import { templateIdSchema, type TemplateId } from '../templates/template-ids'
import { useInventory } from './inventory.store'

const preferencesSchema = z.object({
  template: templateIdSchema,
  language: languageSchema,
  excludedIds: z.array(z.string()),
})

interface ForgeState {
  template: TemplateId
  language: Language
  /** Unticked ids. Stored as exclusions so that new inventory entries appear ticked. */
  excludedIds: string[]
  offer: { title: string; description: string }
  /** Server translations for the current language and inventory. Memory only. */
  translations: Record<string, string>
  setTemplate: (template: TemplateId) => void
  setLanguage: (language: Language) => void
  setOffer: (offer: Partial<ForgeState['offer']>) => void
  toggle: (id: string) => void
  applyForge: (response: ForgeResponse, language: Language) => void
  applyTranslations: (response: ForgeResponse) => void
}

export const useForge = create<ForgeState>()(
  persist(
    (set) => ({
      template: 'sobre',
      language: 'fr',
      excludedIds: [],
      offer: { title: '', description: '' },
      translations: {},
      setTemplate: (template) => set({ template }),
      setLanguage: (language) => set({ language, translations: {} }),
      setOffer: (offer) => set((s) => ({ offer: { ...s.offer, ...offer } })),
      toggle: (id) =>
        set(({ excludedIds }) => ({
          excludedIds: excludedIds.includes(id) ? excludedIds.filter((x) => x !== id) : [...excludedIds, id],
        })),
      applyForge: ({ selectedIds, translations }, language) => {
        const selected = new Set(selectedIds)
        set((s) => ({
          // The language may have changed while the server was answering.
          translations: s.language === language ? translations : s.translations,
          excludedIds: allIds(useInventory.getState().inventory).filter((id) => !selected.has(id)),
        }))
      },
      applyTranslations: ({ translations }) => set({ translations }),
    }),
    {
      name: 'nailsmith:forge',
      partialize: ({ template, language, excludedIds }) => ({ template, language, excludedIds }),
      merge: (persisted, current) => {
        const result = preferencesSchema.safeParse(persisted)
        return result.success ? { ...current, ...result.data } : current
      },
    },
  ),
)

// Translations are keyed by source text: edited texts need a fresh request.
useInventory.subscribe((state, previous) => {
  if (state.inventory !== previous.inventory) useForge.setState({ translations: {} })
})

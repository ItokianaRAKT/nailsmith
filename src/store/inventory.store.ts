import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { inventorySchema, type Inventory } from '../schemas/nailsmith.schema'
import { seedInventory } from './seed'

const STORAGE_KEY = 'nailsmith:inventory'

interface InventoryState {
  /** Last saved, validated inventory: the only one the Forge reads. */
  inventory: Inventory
  /** Working copy edited on the Inventory page. Same reference as `inventory` when nothing changed. */
  draft: Inventory
  edit: (recipe: (draft: Inventory) => void) => void
  replaceDraft: (draft: Inventory) => void
  discard: () => void
  /** Validates and saves the draft. Returns false when it is invalid. */
  save: () => boolean
}

export const useInventory = create<InventoryState>()(
  persist(
    (set, get) => ({
      inventory: seedInventory,
      draft: seedInventory,
      edit: (recipe) => {
        const draft = structuredClone(get().draft)
        recipe(draft)
        set({ draft })
      },
      replaceDraft: (draft) => set({ draft }),
      discard: () => set({ draft: get().inventory }),
      save: () => {
        const result = inventorySchema.safeParse(get().draft)
        if (result.success) set({ inventory: result.data, draft: result.data })
        return result.success
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: ({ inventory }) => ({ inventory }),
      // localStorage is user-editable: never trust it without validation.
      merge: (persisted, current) => {
        if (persisted === undefined) return current
        const result = inventorySchema.safeParse((persisted as { inventory?: unknown } | null)?.inventory)
        if (result.success) return { ...current, inventory: result.data, draft: result.data }
        // Keep the unreadable data aside instead of letting the next save overwrite it.
        localStorage.setItem(`${STORAGE_KEY}:invalid`, JSON.stringify(persisted))
        console.warn(`Stored inventory is invalid; kept under "${STORAGE_KEY}:invalid"`)
        return current
      },
    },
  ),
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api } from '../api/client'
import { inventorySchema, type Inventory } from '../schemas/nailsmith.schema'
import { seedInventory } from './seed'

const STORAGE_KEY = 'nailsmith:inventory'

interface InventoryState {
  /** Last saved, validated inventory: the only one the Forge reads. */
  inventory: Inventory
  /** Working copy edited on the Inventory page. Same reference as `inventory` when nothing changed. */
  draft: Inventory
  /** Saved locally but not yet accepted by the server. */
  unsynced: boolean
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
      unsynced: false,
      edit: (recipe) => {
        const draft = structuredClone(get().draft)
        recipe(draft)
        set({ draft })
      },
      replaceDraft: (draft) => set({ draft }),
      discard: () => set({ draft: get().inventory }),
      save: () => {
        const result = inventorySchema.safeParse(get().draft)
        if (result.success) set({ inventory: result.data, draft: result.data, unsynced: api.isRemote })
        return result.success
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: ({ inventory, unsynced }) => ({ inventory, unsynced }),
      // localStorage is user-editable: never trust it without validation.
      merge: (persisted, current) => {
        if (persisted === undefined) return current
        const stored = persisted as { inventory?: unknown; unsynced?: unknown } | null
        const result = inventorySchema.safeParse(stored?.inventory)
        if (result.success)
          return { ...current, inventory: result.data, draft: result.data, unsynced: stored?.unsynced === true }
        // Keep the unreadable data aside instead of letting the next save overwrite it.
        localStorage.setItem(`${STORAGE_KEY}:invalid`, JSON.stringify(persisted))
        console.warn(`Stored inventory is invalid; kept under "${STORAGE_KEY}:invalid"`)
        return current
      },
    },
  ),
)

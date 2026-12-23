import { api } from '../api/client'
import { useInventory } from './inventory.store'

/** Pushes unsent local changes, otherwise adopts the server copy. No-op offline. */
export async function syncInventory(): Promise<void> {
  if (!api.isRemote) return
  const { inventory, unsynced } = useInventory.getState()
  if (unsynced) {
    await api.putInventory(inventory)
    if (useInventory.getState().inventory === inventory) useInventory.setState({ unsynced: false })
    return
  }
  const remote = await api.getInventory()
  // The user may have saved while the request was in flight: their version wins.
  if (!remote || useInventory.getState().unsynced) return
  useInventory.setState((s) => ({ inventory: remote, draft: s.draft === s.inventory ? remote : s.draft }))
}

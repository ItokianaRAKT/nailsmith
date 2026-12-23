import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Header, type Page } from './components/Header'
import { InventoryPage } from './pages/InventoryPage'
import { inventoryErrors } from './schemas/nailsmith.schema'
import { useInventory } from './store/inventory.store'

const subscribeToHash = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function App() {
  const page: Page = useSyncExternalStore(subscribeToHash, () => location.hash) === '#inventaire' ? 'inventaire' : 'atelier'
  const { inventory, draft, save } = useInventory()
  const [showErrors, setShowErrors] = useState(false)
  const errors = useMemo(() => (showErrors ? inventoryErrors(draft) : {}), [showErrors, draft])
  const errorCount = Object.keys(errors).length
  const dirty = draft !== inventory

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  return (
    <>
      <Header page={page}>
        {page === 'inventaire' && (
          <button type="button" className="btn btn-primary" disabled={!dirty} onClick={() => setShowErrors(!save())}>
            <span className="sm:hidden">Enregistrer</span>
            <span className="hidden sm:inline">Enregistrer les modifications</span>
          </button>
        )}
      </Header>
      {errorCount > 0 && page === 'inventaire' && (
        <p role="alert" className="border-b border-danger/30 bg-red-50 px-4 py-2 text-center text-danger">
          Non enregistré : {errorCount} champ{errorCount > 1 ? 's' : ''} à corriger ci-dessous.
        </p>
      )}
      {page === 'inventaire' && <InventoryPage errors={errors} />}
    </>
  )
}

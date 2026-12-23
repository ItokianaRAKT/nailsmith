import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Header, type Page } from './components/Header'
import { ForgePage } from './pages/ForgePage'
import { InventoryPage } from './pages/InventoryPage'
import { inventoryErrors } from './schemas/nailsmith.schema'
import { useForge } from './store/forge.store'
import { useInventory } from './store/inventory.store'
import { syncInventory } from './store/sync'
import { TEMPLATES } from './templates'
import { buildCv } from './templates/build-cv'

const subscribeToHash = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** Browsers suggest the document title as the PDF file name. */
function exportPdf(fullName: string) {
  const title = document.title
  document.title = `CV ${fullName}`
  window.addEventListener('afterprint', () => (document.title = title), { once: true })
  window.print()
}

export function App() {
  const [syncError, setSyncError] = useState('')
  const sync = () =>
    syncInventory().then(
      () => setSyncError(''),
      (error: Error) => setSyncError(error.message),
    )
  useEffect(() => void sync(), [])

  const page: Page = useSyncExternalStore(subscribeToHash, () => location.hash) === '#inventaire' ? 'inventaire' : 'atelier'
  const { inventory, draft, save } = useInventory()
  const [showErrors, setShowErrors] = useState(false)
  const errors = useMemo(() => (showErrors ? inventoryErrors(draft) : {}), [showErrors, draft])
  const errorCount = Object.keys(errors).length
  const dirty = draft !== inventory

  const { template, language, excludedIds, translations } = useForge()
  const { cv, untranslated } = useMemo(
    () => buildCv(inventory, excludedIds, language, translations),
    [inventory, excludedIds, language, translations],
  )
  const { Component: Template } = TEMPLATES[template]

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const saveDraft = () => {
    const saved = save()
    setShowErrors(!saved)
    if (saved) void sync()
  }

  return (
    <>
      <div className="print:hidden">
        <Header page={page}>
          {page === 'inventaire' ? (
            <button type="button" className="btn btn-primary" disabled={!dirty} onClick={saveDraft}>
              Enregistrer<span className="max-sm:sr-only"> les modifications</span>
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => exportPdf(inventory.personal.fullName)}>
              Exporter en PDF
            </button>
          )}
        </Header>
        {syncError && (
          <p role="alert" className="border-b border-danger/30 bg-red-50 px-4 py-2 text-center text-danger">
            {syncError}. Vos données restent enregistrées dans ce navigateur.{' '}
            <button type="button" className="font-medium underline" onClick={() => void sync()}>
              Réessayer
            </button>
          </p>
        )}
        {errorCount > 0 && page === 'inventaire' && (
          <p role="alert" className="border-b border-danger/30 bg-red-50 px-4 py-2 text-center text-danger">
            Non enregistré : {errorCount} champ{errorCount > 1 ? 's' : ''} à corriger ci-dessous.
          </p>
        )}
        {page === 'inventaire' ? <InventoryPage errors={errors} /> : <ForgePage cv={cv} untranslated={untranslated} />}
      </div>
      {/* Unscaled copy, the only thing that prints: export works from any view, mobile included. */}
      <div className="print-sheet">
        <Template cv={cv} />
      </div>
    </>
  )
}

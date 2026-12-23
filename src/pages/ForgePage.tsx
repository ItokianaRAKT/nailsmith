import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { CvPreview } from '../components/CvPreview'
import { FieldError } from '../components/Field'
import { OfferForm } from '../components/OfferForm'
import { SelectionChecklist } from '../components/SelectionChecklist'
import { TemplatePicker } from '../components/TemplatePicker'
import { forgeContent, type Language } from '../schemas/forge.schema'
import { useForge } from '../store/forge.store'
import { useInventory } from '../store/inventory.store'
import type { Cv } from '../templates/build-cv'

const LANGUAGES: [Language, string][] = [
  ['fr', 'Français'],
  ['en', 'English'],
]
const VIEWS = [
  ['settings', 'Réglages'],
  ['preview', 'Aperçu'],
] as const

export function ForgePage({ cv, untranslated }: { cv: Cv; untranslated: string[] }) {
  const { language, setLanguage, applyTranslations } = useForge()
  const inventory = useInventory((s) => s.inventory)
  const [translationError, setTranslationError] = useState('')
  const [view, setView] = useState<'settings' | 'preview'>('settings')

  // Offline, buildCv translates on its own. With a server, ask it once per language and inventory.
  useEffect(() => {
    setTranslationError('')
    if (!api.isRemote || Object.keys(useForge.getState().translations).length > 0) return
    const controller = new AbortController()
    api
      .forge({ ...forgeContent(inventory), language, offer: null, selectedIds: [] }, controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) applyTranslations(response)
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setTranslationError(`Traduction indisponible : ${error.message}`)
      })
    return () => controller.abort()
  }, [language, inventory, applyTranslations])

  return (
    <main className="lg:grid lg:grid-cols-[minmax(0,41fr)_minmax(0,59fr)]">
      <h1 className="sr-only">Atelier de Forge</h1>
      <div className="flex gap-1 border-b border-line bg-white px-4 lg:hidden">
        {VIEWS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            className="flex-1 border-b-2 border-transparent py-2.5 font-medium text-muted aria-pressed:border-cobalt aria-pressed:text-cobalt"
            onClick={() => setView(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={`mx-auto w-full max-w-2xl space-y-3 p-4 lg:block ${view === 'settings' ? '' : 'hidden'}`}>
        <TemplatePicker cv={cv} />
        <fieldset className="card">
          <legend className="sr-only">Langue du CV</legend>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">2. Langue du CV</h2>
            <div className="flex rounded-lg bg-canvas p-1">
              {LANGUAGES.map(([id, label]) => (
                <label
                  key={id}
                  lang={id}
                  className="rounded-md px-3 py-1 font-medium text-muted has-checked:bg-cobalt has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-cyan"
                >
                  <input
                    type="radio"
                    name="language"
                    className="sr-only"
                    checked={language === id}
                    onChange={() => setLanguage(id)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
          <div role="alert">
            <FieldError message={translationError} />
          </div>
          {untranslated.length > 0 && (
            <details className="mt-2 text-xs text-muted">
              <summary className="cursor-pointer">
                {untranslated.length} texte{untranslated.length > 1 ? 's' : ''} sans traduction, laissé
                {untranslated.length > 1 ? 's' : ''} dans la langue d'origine
              </summary>
              <ul className="mt-1 list-disc pl-5">
                {untranslated.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </details>
          )}
        </fieldset>
        <OfferForm />
        <SelectionChecklist />
      </div>

      <div
        className={`lg:sticky lg:top-(--header-height) lg:block lg:h-[calc(100dvh-var(--header-height))] lg:border-l lg:border-line ${view === 'preview' ? '' : 'hidden'}`}
      >
        <CvPreview cv={cv} />
      </div>
    </main>
  )
}

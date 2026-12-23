import { Plus, User } from 'lucide-react'
import { useRef, useState } from 'react'
import { Field } from '../components/Field'
import { PhotoField } from '../components/PhotoField'
import { SectionEditor } from '../components/SectionEditor'
import { SECTION_KINDS } from '../schemas/section-kinds'
import { inventorySchema, type FieldErrors, type Personal, type SectionKind } from '../schemas/nailsmith.schema'
import { useInventory } from '../store/inventory.store'
import { emptyItem } from '../store/seed'

const PERSONAL_FIELDS: { key: keyof Personal; label: string; type?: string; wide?: boolean; autoComplete?: string }[] = [
  { key: 'fullName', label: 'Nom complet', autoComplete: 'name' },
  { key: 'headline', label: 'Titre principal', autoComplete: 'organization-title' },
  { key: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { key: 'phone', label: 'Téléphone', type: 'tel', autoComplete: 'tel' },
  { key: 'location', label: 'Ville / Remote', wide: true },
  { key: 'github', label: 'GitHub' },
  { key: 'portfolio', label: 'Portfolio' },
]

export function InventoryPage({ errors }: { errors: FieldErrors }) {
  const { inventory, draft, edit, replaceDraft, discard } = useInventory()
  const [restoreError, setRestoreError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const kindMenu = useRef<HTMLDivElement>(null)

  const addSection = (kind: SectionKind) => {
    edit((d) => d.sections.push({ id: crypto.randomUUID(), kind, title: 'Nouvelle section', items: [emptyItem()] }))
    kindMenu.current?.hidePopover()
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(inventory, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'nailsmith-inventaire.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const restore = async (file: File | undefined) => {
    if (!file) return
    try {
      // Goes into the draft only: nothing is overwritten until the user saves.
      replaceDraft(inventorySchema.parse(JSON.parse(await file.text())))
      setRestoreError('')
    } catch {
      setRestoreError("Ce fichier n'est pas une sauvegarde Nailsmith valide.")
    }
  }

  return (
    <>
      <main className="mx-auto max-w-3xl space-y-3 px-4 pt-6 pb-28">
        <h1 className="text-2xl font-bold">Inventaire permanent</h1>
        <p className="pb-3 text-muted">
          Votre base de données maître. Tout ce que vous avez accompli, stocké au même endroit pour alimenter l'Atelier.
        </p>

        <section className="card" aria-labelledby="personal-title">
          <h2 id="personal-title" className="mb-3 flex items-center gap-2 text-base font-semibold">
            <User size={18} className="text-cobalt" aria-hidden /> Informations personnelles
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {PERSONAL_FIELDS.map(({ key, label, wide, ...input }) => (
              <Field
                key={key}
                {...input}
                label={label}
                className={wide ? 'sm:col-span-2' : ''}
                value={draft.personal[key]}
                error={errors[`personal.${key}`]}
                onChange={(value) => edit((d) => void (d.personal[key] = value))}
              />
            ))}
            <PhotoField
              value={draft.personal.photo}
              error={errors['personal.photo']}
              onChange={(photo) => edit((d) => void (d.personal.photo = photo))}
            />
          </div>
        </section>

        {draft.sections.map((section, index) => (
          <SectionEditor key={section.id} section={section} index={index} errors={errors} />
        ))}
      </main>

      <footer className="fixed inset-x-0 bottom-0 border-t border-line bg-white px-4 py-2">
        {restoreError && (
          <p role="alert" className="pb-1 text-center text-danger">
            {restoreError}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:gap-x-4">
          <button type="button" className="btn" popoverTarget="section-kinds">
            <Plus size={14} aria-hidden /> <span className="max-sm:sr-only">Nouvelle </span>section
          </button>
          <button type="button" className="py-1 hover:text-cobalt" onClick={() => fileInput.current?.click()}>
            Restaurer<span className="max-sm:sr-only"> une sauvegarde</span>
          </button>
          <button type="button" className="py-1 hover:text-cobalt" onClick={download}>
            Télécharger<span className="max-sm:sr-only"> une sauvegarde</span>
          </button>
          {draft !== inventory && (
            <button type="button" className="py-1 text-danger hover:underline" onClick={discard}>
              Annuler<span className="max-sm:sr-only"> les modifications</span>
            </button>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            void restore(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <div
          ref={kindMenu}
          id="section-kinds"
          popover="auto"
          className="fixed inset-auto bottom-14 left-1/2 w-64 -translate-x-1/2 rounded-lg border border-line bg-white p-1 text-ink shadow-lg"
        >
          {(Object.keys(SECTION_KINDS) as SectionKind[]).map((kind) => {
            const { Icon, label } = SECTION_KINDS[kind]
            return (
              <button
                key={kind}
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left hover:bg-canvas hover:text-cobalt"
                onClick={() => addSection(kind)}
              >
                <Icon size={16} aria-hidden /> {label}
              </button>
            )
          })}
        </div>
      </footer>
    </>
  )
}

import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { LANGUAGE_LEVELS, SECTION_KINDS } from '../schemas/section-kinds'
import type { FieldErrors, Item, Section } from '../schemas/nailsmith.schema'
import { emptyItem } from '../store/seed'
import { useInventory } from '../store/inventory.store'
import { Field, FieldError } from './Field'

interface SectionEditorProps {
  section: Section
  index: number
  errors: FieldErrors
}

export function SectionEditor({ section, index, errors }: SectionEditorProps) {
  const edit = useInventory((s) => s.edit)
  const path = `sections.${index}`
  const { Icon, addLabel } = SECTION_KINDS[section.kind]
  const isTimeline = section.kind === 'experience' || section.kind === 'education'
  const isChips = section.kind === 'skills' || section.kind === 'languages'

  const editSection = (recipe: (section: Section) => void) =>
    edit((draft) => {
      const target = draft.sections[index]
      if (target) recipe(target)
    })
  const editItem = (itemIndex: number, recipe: (item: Item) => void) =>
    editSection((s) => {
      const target = s.items[itemIndex]
      if (target) recipe(target)
    })
  const removeItem = (itemIndex: number) => editSection((s) => s.items.splice(itemIndex, 1))

  const addButton = (
    <button
      type="button"
      className={`btn ${isTimeline ? 'btn-primary' : 'text-xs'}`}
      onClick={() => editSection((s) => s.items.push(emptyItem()))}
    >
      <Plus size={14} aria-hidden /> {addLabel}
    </button>
  )

  return (
    <section className="card" aria-label={section.title || 'Section sans titre'}>
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <Icon size={18} className="text-cobalt" aria-hidden />
        <label className="flex min-w-40 flex-1 items-center gap-1.5">
          <span className="sr-only">Titre de la section</span>
          <input
            className="field-sizing-content max-w-full min-w-24 rounded-sm border-b border-transparent bg-transparent text-base font-semibold hover:border-line aria-invalid:border-danger"
            value={section.title}
            aria-invalid={!!errors[`${path}.title`]}
            placeholder="Titre de la section"
            onChange={(e) => editSection((s) => void (s.title = e.target.value))}
          />
          <Pencil size={13} className="shrink-0 text-muted" aria-hidden />
        </label>
        {isTimeline && addButton}
        <button
          type="button"
          className="btn-icon"
          aria-label={`Supprimer la section ${section.title}`}
          onClick={() => edit((draft) => draft.sections.splice(index, 1))}
        >
          <Trash2 size={16} />
        </button>
        <FieldError message={errors[`${path}.title`]} />
      </header>

      {isTimeline && (
        <ul className="space-y-2.5">
          {section.items.map((item, i) => (
            <EntryEditor
              key={item.id}
              item={item}
              path={`${path}.items.${i}`}
              errors={errors}
              isEducation={section.kind === 'education'}
              onEdit={(recipe) => editItem(i, recipe)}
              onRemove={() => removeItem(i)}
            />
          ))}
        </ul>
      )}

      {isChips && (
        <ul className="flex flex-wrap items-center gap-2">
          {section.items.map((item, i) => (
            <li
              key={item.id}
              className={`inline-flex items-center rounded-full border bg-canvas pl-3 ${errors[`${path}.items.${i}.title`] ? 'border-danger' : 'border-line'}`}
            >
              <input
                className="field-sizing-content min-w-12 bg-transparent py-1"
                aria-label={section.kind === 'skills' ? 'Compétence' : 'Langue'}
                aria-invalid={!!errors[`${path}.items.${i}.title`]}
                size={Math.max(4, item.title.length)}
                value={item.title}
                autoFocus={!item.title}
                onChange={(e) => editItem(i, (it) => void (it.title = e.target.value))}
              />
              {section.kind === 'languages' && (
                <select
                  className="bg-transparent py-1 text-muted"
                  aria-label={`Niveau en ${item.title || 'langue'}`}
                  value={item.level}
                  onChange={(e) => editItem(i, (it) => void (it.level = Number(e.target.value)))}
                >
                  {LANGUAGE_LEVELS.fr.map((label, l) => (
                    <option key={label} value={l + 1}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                className="btn-icon rounded-full"
                aria-label={`Supprimer ${item.title}`}
                onClick={() => removeItem(i)}
              >
                <X size={14} />
              </button>
            </li>
          ))}
          <li>{addButton}</li>
        </ul>
      )}

      {section.kind === 'profile' && (
        <ul className="space-y-2">
          {section.items.map((item, i) => (
            <li key={item.id} className="flex items-start gap-1">
              <div className="flex-1">
                <textarea
                  className="field field-sizing-content"
                  rows={3}
                  aria-label="Paragraphe"
                  aria-invalid={!!errors[`${path}.items.${i}.title`]}
                  value={item.title}
                  onChange={(e) => editItem(i, (it) => void (it.title = e.target.value))}
                />
                <FieldError message={errors[`${path}.items.${i}.title`]} />
              </div>
              <button type="button" className="btn-icon" aria-label="Supprimer le paragraphe" onClick={() => removeItem(i)}>
                <Trash2 size={16} />
              </button>
            </li>
          ))}
          <li>{addButton}</li>
        </ul>
      )}
    </section>
  )
}

interface EntryEditorProps {
  item: Item
  path: string
  errors: FieldErrors
  isEducation: boolean
  onEdit: (recipe: (item: Item) => void) => void
  onRemove: () => void
}

function EntryEditor({ item, path, errors, isEducation, onEdit, onRemove }: EntryEditorProps) {
  const [open, setOpen] = useState(!item.title)
  const fields = [
    ['title', isEducation ? 'Diplôme' : 'Projet ou poste'],
    ['subtitle', isEducation ? 'Établissement' : 'Entreprise ou rôle'],
    ['period', 'Période'],
    ['location', 'Lieu'],
    ['stack', 'Stack / mots-clés'],
  ] as const
  // A hidden field must not hide its own validation error.
  const expanded = open || fields.some(([key]) => errors[`${path}.${key}`])

  return (
    <li className="rounded-md border border-line bg-canvas/60 p-3">
      <div className="flex items-start gap-1">
        <button
          type="button"
          className="group min-w-0 flex-1 text-left"
          aria-expanded={expanded}
          onClick={() => setOpen(!expanded)}
        >
          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-semibold group-hover:text-cobalt">
              <Pencil size={13} className="mr-1.5 inline text-cobalt" aria-label="Modifier" />
              {item.title || 'Nouvel élément'}
            </span>
            <span className="text-xs text-muted">{item.period}</span>
          </span>
          <span className="block text-xs text-muted">{[item.subtitle, item.stack].filter(Boolean).join(' · ')}</span>
        </button>
        <button type="button" className="btn-icon -my-1" aria-label={`Supprimer ${item.title}`} onClick={onRemove}>
          <Trash2 size={16} />
        </button>
      </div>

      {expanded && (
        <div className="my-3 grid gap-3 sm:grid-cols-2">
          {fields.map(([key, label]) => (
            <Field
              key={key}
              label={label}
              value={item[key]}
              error={errors[`${path}.${key}`]}
              autoFocus={key === 'title' && !item.title}
              className={key === 'stack' ? 'sm:col-span-2' : ''}
              onChange={(value) => onEdit((it) => void (it[key] = value))}
            />
          ))}
        </div>
      )}

      <ul className="mt-1">
        {item.bullets.map((bullet, b) => (
          <li key={bullet.id} className="flex items-start gap-1.5">
            <span aria-hidden className="mt-1.5 pl-1">
              •
            </span>
            <div className="flex-1">
              <textarea
                className="field-sizing-content w-full resize-none rounded-sm border border-transparent bg-transparent px-1 py-1 hover:border-line focus:bg-white aria-invalid:border-danger"
                rows={1}
                aria-label="Point"
                aria-invalid={!!errors[`${path}.bullets.${b}.text`]}
                value={bullet.text}
                autoFocus={!bullet.text}
                onChange={(e) =>
                  onEdit((it) => {
                    const target = it.bullets[b]
                    if (target) target.text = e.target.value
                  })
                }
              />
              <FieldError message={errors[`${path}.bullets.${b}.text`]} />
            </div>
            <button
              type="button"
              className="btn-icon"
              aria-label={`Supprimer le point ${b + 1}`}
              onClick={() => onEdit((it) => it.bullets.splice(b, 1))}
            >
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn mt-1 px-2 py-1 text-xs"
        onClick={() => onEdit((it) => it.bullets.push({ id: crypto.randomUUID(), text: '' }))}
      >
        <Plus size={12} aria-hidden /> Ajouter un point
      </button>
    </li>
  )
}

import { useForge } from '../store/forge.store'
import { useInventory } from '../store/inventory.store'

export function SelectionChecklist() {
  const sections = useInventory((s) => s.inventory.sections)
  const { excludedIds, toggle } = useForge()
  const excluded = new Set(excludedIds)

  const checkbox = (id: string, label: string, className = '') => (
    <label className={`flex items-start gap-2 py-0.5 ${excluded.has(id) ? 'text-slate-500' : ''} ${className}`}>
      <input
        type="checkbox"
        className="mt-0.5 size-4 shrink-0 accent-cobalt"
        checked={!excluded.has(id)}
        onChange={() => toggle(id)}
      />
      <span className="min-w-0">{label}</span>
    </label>
  )

  return (
    <section className="card" aria-labelledby="selection-title">
      <h2 id="selection-title" className="font-semibold">
        4. Sélection pour ce CV (Dernier mot)
      </h2>
      <p className="mt-0.5 text-xs text-muted">Cochez les éléments à inclure d'après votre Inventaire</p>

      {sections
        .filter((section) => section.items.length > 0)
        .map((section) => {
          const inline = section.kind === 'skills' || section.kind === 'languages'
          return (
            <fieldset key={section.id} className="mt-3">
              <legend className="mb-1 text-xs font-medium tracking-wide text-muted uppercase">{section.title}</legend>
              <ul className={inline ? 'flex flex-wrap gap-x-4' : 'space-y-1'}>
                {section.items.map((item) => (
                  <li key={item.id}>
                    {checkbox(item.id, item.subtitle ? `${item.title} — ${item.subtitle}` : item.title)}
                    {!excluded.has(item.id) && item.bullets.length > 0 && (
                      <ul className="pl-6">
                        {item.bullets.map((bullet) => (
                          <li key={bullet.id}>{checkbox(bullet.id, bullet.text, 'text-xs')}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </fieldset>
          )
        })}

      <a href="#inventaire" className="mt-4 inline-block text-xs text-muted hover:text-cobalt hover:underline">
        Modifier le texte dans l'Inventaire →
      </a>
    </section>
  )
}

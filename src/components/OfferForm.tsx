import { Zap } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { forgeLocally } from '../api/local-engine'
import { offerSchema } from '../schemas/forge.schema'
import { useForge } from '../store/forge.store'
import { useInventory } from '../store/inventory.store'
import { FieldError } from './Field'

export function OfferForm() {
  const { offer, setOffer, language, applyForge } = useForge()
  const inventory = useInventory((s) => s.inventory)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setDone(false)
    const parsed = offerSchema.safeParse(offer)
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Offre invalide')
    setError('')
    applyForge(forgeLocally({ inventory, language, offer: parsed.data, selectedIds: [] }))
    setDone(true)
  }

  return (
    <form className="card space-y-2" onSubmit={submit} aria-labelledby="offer-title">
      <h2 id="offer-title" className="font-semibold">
        3. Offre ciblée
      </h2>
      <input
        className="field"
        aria-label="Titre du poste"
        placeholder="Titre du poste, ex. Développeur Fullstack Node.js / React"
        value={offer.title}
        onChange={(e) => setOffer({ title: e.target.value })}
      />
      <textarea
        className="field"
        rows={3}
        aria-label="Description de l'offre"
        placeholder="Collez ici la description de l'offre…"
        value={offer.description}
        onChange={(e) => setOffer({ description: e.target.value })}
      />
      <div role="alert">
        <FieldError message={error} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary">
          <Zap size={14} aria-hidden /> Forger la sélection IA
        </button>
        <p role="status" className="text-xs text-muted">
          {done && 'Sélection mise à jour. Ajustez-la ci-dessous.'}
        </p>
      </div>
    </form>
  )
}

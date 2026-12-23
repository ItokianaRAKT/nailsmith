import { Zap } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '../api/client'
import { forgeContent, offerSchema } from '../schemas/forge.schema'
import { useForge } from '../store/forge.store'
import { useInventory } from '../store/inventory.store'
import { allIds } from '../templates/build-cv'
import { FieldError } from './Field'

export function OfferForm() {
  const { offer, setOffer, language, excludedIds, applyForge } = useForge()
  const inventory = useInventory((s) => s.inventory)
  const [error, setError] = useState('')
  const [status, setStatus] = useState<'idle' | 'busy' | 'done'>('idle')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setStatus('idle')
    const parsed = offerSchema.safeParse(offer)
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Offre invalide')
    setError('')
    setStatus('busy')
    try {
      const response = await api.forge({
        ...forgeContent(inventory),
        language,
        offer: parsed.data,
        selectedIds: allIds(inventory).filter((id) => !excludedIds.includes(id)),
      })
      applyForge(response, language)
      setStatus('done')
    } catch (cause) {
      setError(`${cause instanceof Error ? cause.message : 'Erreur inconnue'}. Votre sélection n'a pas changé.`)
      setStatus('idle')
    }
  }

  return (
    <form className="card space-y-2" onSubmit={(event) => void submit(event)} aria-labelledby="offer-title">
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
        <button type="submit" className="btn btn-primary" disabled={status === 'busy'}>
          <Zap size={14} aria-hidden /> {status === 'busy' ? 'Forge en cours…' : 'Forger la sélection IA'}
        </button>
        <p role="status" className="text-xs text-muted">
          {status === 'done' && 'Sélection mise à jour. Ajustez-la ci-dessous.'}
        </p>
      </div>
    </form>
  )
}

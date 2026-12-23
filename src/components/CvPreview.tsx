import { ZoomIn, ZoomOut } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useForge } from '../store/forge.store'
import type { Cv } from '../templates/build-cv'
import { A4, CvSheet } from './CvSheet'

/** Room for the sheet's outline and shadow. */
const MARGIN = 16

export function CvPreview({ cv }: { cv: Cv }) {
  const template = useForge((s) => s.template)
  const box = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(0.5)
  const [actualSize, setActualSize] = useState(false)
  const [pages, setPages] = useState(1)

  useLayoutEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      if (!element.clientWidth) return
      const byWidth = (element.clientWidth - MARGIN) / A4.width
      // Side by side, the whole page fits in view; stacked, only the width matters.
      const sideBySide = window.matchMedia('(min-width: 64rem)').matches
      setFit(Math.min(1, byWidth, sideBySide ? (element.clientHeight - MARGIN) / A4.height : 1))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const ZoomIcon = actualSize ? ZoomOut : ZoomIn
  return (
    <div className="flex h-full flex-col p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p role="status" className="text-xs text-danger">
          {pages > 1 && `Le CV tient sur ${pages} pages. Décochez des éléments pour revenir à une seule.`}
        </p>
        <button
          type="button"
          className="btn shrink-0 text-xs"
          aria-label={actualSize ? 'Ajuster la page à la fenêtre' : 'Afficher à la taille réelle'}
          onClick={() => setActualSize(!actualSize)}
        >
          <ZoomIcon size={14} aria-hidden /> {actualSize ? 100 : Math.round(fit * 100)}% (A4)
        </button>
      </div>
      <div ref={box} className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto my-1 w-fit shadow-md ring-1 ring-line">
          <CvSheet cv={cv} template={template} scale={actualSize ? 1 : fit} onPageCount={setPages} />
        </div>
      </div>
    </div>
  )
}

import { useLayoutEffect, useRef, useState } from 'react'
import { useForge } from '../store/forge.store'
import { TEMPLATES } from '../templates'
import type { Cv } from '../templates/build-cv'
import type { TemplateId } from '../templates/template-ids'
import { A4, CvSheet } from './CvSheet'

/** Thumbnails are the real templates rendered with the current resume. */
export function TemplatePicker({ cv }: { cv: Cv }) {
  const { template, setTemplate } = useForge()
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">1. Choisir un template</legend>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {(Object.keys(TEMPLATES) as TemplateId[]).map((id) => (
          <label
            key={id}
            className="flex flex-col gap-2 rounded-lg border border-line bg-white p-2 transition-colors hover:border-cyan has-checked:border-cobalt has-checked:bg-sky-50 has-checked:ring-1 has-checked:ring-cobalt has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cyan"
          >
            <span className="flex flex-1 items-start gap-1.5 text-xs font-medium">
              <input
                type="radio"
                name="template"
                className="mt-px size-3.5 shrink-0 accent-cobalt outline-none"
                checked={template === id}
                onChange={() => setTemplate(id)}
              />
              {TEMPLATES[id].name}
            </span>
            <Thumbnail cv={cv} template={id} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Thumbnail({ cv, template }: { cv: Cv; template: TemplateId }) {
  const box = useRef<HTMLSpanElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new ResizeObserver(() => setWidth(element.clientWidth))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <span
      ref={box}
      inert
      aria-hidden
      className="pointer-events-none mx-auto block aspect-[210/297] w-full max-w-36 overflow-hidden rounded-sm border border-line bg-white"
    >
      {width > 0 && <CvSheet cv={cv} template={template} scale={width / A4.width} />}
    </span>
  )
}

import { useLayoutEffect, useRef, useState } from 'react'
import { TEMPLATES } from '../templates'
import type { Cv } from '../templates/build-cv'
import type { TemplateId } from '../templates/template-ids'

const PX_PER_MM = 96 / 25.4
export const A4 = { width: 210 * PX_PER_MM, height: 297 * PX_PER_MM }

interface CvSheetProps {
  cv: Cv
  template: TemplateId
  scale: number
  onPageCount?: (pages: number) => void
}

/** The A4 sheet at its real size, visually scaled. */
export function CvSheet({ cv, template, scale, onPageCount }: CvSheetProps) {
  const sheet = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(A4.height)
  const { Component } = TEMPLATES[template]

  useLayoutEffect(() => {
    const element = sheet.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      if (!element.offsetHeight) return
      setHeight(element.offsetHeight)
      // 2px of slack for sub-pixel rounding.
      onPageCount?.(Math.ceil((element.offsetHeight - 2) / A4.height))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [onPageCount])

  return (
    <div className="overflow-hidden" style={{ width: A4.width * scale, height: height * scale }}>
      <div ref={sheet} className="origin-top-left" style={{ width: A4.width, transform: `scale(${scale})` }}>
        <Component cv={cv} />
      </div>
    </div>
  )
}

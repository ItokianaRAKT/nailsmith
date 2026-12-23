import { useRef, useState } from 'react'
import { FieldError } from './Field'

const SIZE = 320

/** Center-crops the picked image to a small square JPEG so it fits in localStorage. */
async function toSquareJpeg(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('canvas unavailable')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, SIZE, SIZE)
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
  return canvas.toDataURL('image/jpeg', 0.88)
}

interface PhotoFieldProps {
  value: string
  error?: string | undefined
  onChange: (value: string) => void
}

export function PhotoField({ value, error, onChange }: PhotoFieldProps) {
  const input = useRef<HTMLInputElement>(null)
  const [failed, setFailed] = useState(false)

  const pick = async (file: File | undefined) => {
    if (!file) return
    try {
      onChange(await toSquareJpeg(file))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  return (
    <div className="sm:col-span-2">
      <p className="mb-1 text-xs font-medium">Photo du CV (facultative)</p>
      <div className="flex items-center gap-2">
        {value && <img src={value} alt="Photo du CV" className="size-10 rounded-full border border-line" />}
        <button type="button" className="btn" onClick={() => input.current?.click()}>
          {value ? 'Changer' : 'Choisir une photo'}
        </button>
        {value && (
          <button type="button" className="btn" onClick={() => onChange('')}>
            Retirer
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <FieldError message={failed ? 'Impossible de lire cette image' : error} />
    </div>
  )
}

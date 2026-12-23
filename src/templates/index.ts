import '@fontsource/alegreya/latin-400-italic.css'
import '@fontsource/alegreya/latin-400.css'
import '@fontsource/alegreya/latin-700.css'
import '@fontsource/crimson-text/latin-400-italic.css'
import '@fontsource/crimson-text/latin-400.css'
import '@fontsource/crimson-text/latin-700.css'
import '@fontsource/zilla-slab/latin-400.css'
import '@fontsource/zilla-slab/latin-700.css'
import type { ComponentType } from 'react'
import type { Cv } from './build-cv'
import { ColonnesTemplate } from './ColonnesTemplate'
import './cv.css'
import { EditorialTemplate } from './EditorialTemplate'
import { ElegantTemplate } from './ElegantTemplate'
import { SobreTemplate } from './SobreTemplate'
import type { TemplateId } from './template-ids'

export const TEMPLATES: Record<TemplateId, { name: string; Component: ComponentType<{ cv: Cv }> }> = {
  sobre: { name: 'Sobre ATS', Component: SobreTemplate },
  colonnes: { name: 'Moderne 2 colonnes', Component: ColonnesTemplate },
  editorial: { name: 'Éditorial', Component: EditorialTemplate },
  elegant: { name: 'Élégant', Component: ElegantTemplate },
}

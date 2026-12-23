import { AlignLeft, BriefcaseBusiness, GraduationCap, Languages, Wrench, type LucideIcon } from 'lucide-react'
import type { SectionKind } from './nailsmith.schema'

export const SECTION_KINDS: Record<SectionKind, { label: string; addLabel: string; Icon: LucideIcon }> = {
  experience: { label: 'Projets / expériences', addLabel: 'Nouveau projet', Icon: BriefcaseBusiness },
  education: { label: 'Formations / diplômes', addLabel: 'Nouvelle formation', Icon: GraduationCap },
  skills: { label: 'Liste de compétences', addLabel: 'Ajouter une compétence', Icon: Wrench },
  languages: { label: 'Langues avec niveau', addLabel: 'Ajouter une langue', Icon: Languages },
  profile: { label: 'Texte libre', addLabel: 'Ajouter un paragraphe', Icon: AlignLeft },
}

/** Index + 1 is the item's `level`. */
export const LANGUAGE_LEVELS = {
  fr: ['Débutant', 'Intermédiaire', 'Professionnel', 'Courant', 'Natif'],
  en: ['Beginner', 'Intermediate', 'Professional', 'Fluent', 'Native'],
}

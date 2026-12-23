import type { Section } from '../schemas/nailsmith.schema'
import { SECTION_KINDS } from '../schemas/section-kinds'
import type { Cv } from './build-cv'
import { Bullets, Contacts, Photo, SectionBody, Subtitle } from './parts'

const inSidebar = (section: Section) => section.kind === 'profile' || section.kind === 'languages'

export function ColonnesTemplate({ cv: { personal, sections, language } }: { cv: Cv }) {
  return (
    <article className="cv cv-colonnes" lang={language}>
      <aside>
        <h1>{personal.fullName}</h1>
        <p className="cv-headline">{personal.headline}</p>
        <Photo src={personal.photo} />
        <Contacts personal={personal} order={['email', 'phone', 'location', 'github', 'portfolio']} />
        {sections.filter(inSidebar).map((section) => (
          <Block key={section.id} section={section} />
        ))}
      </aside>
      <div>
        {sections
          .filter((section) => !inSidebar(section))
          .map((section) => (
            <Block key={section.id} section={section} />
          ))}
      </div>
    </article>
  )
}

function Block({ section }: { section: Section }) {
  const { Icon } = SECTION_KINDS[section.kind]
  return (
    <section>
      <h2>
        <Icon strokeWidth={2.5} aria-hidden /> {section.title}
      </h2>
      <SectionBody
        section={section}
        entry={(item) => (
          <>
            <h3>{item.title}</h3>
            <Subtitle item={item} />
            <p>{[item.period, item.location].filter(Boolean).join(' | ')}</p>
            <Bullets item={item} />
          </>
        )}
      />
    </section>
  )
}

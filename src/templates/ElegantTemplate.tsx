import type { Cv } from './build-cv'
import { Bullets, Contacts, Photo, SectionBody, Subtitle } from './parts'

export function ElegantTemplate({ cv: { personal, sections, language } }: { cv: Cv }) {
  return (
    <article className="cv cv-elegant" lang={language}>
      <header>
        <Photo src={personal.photo} />
        <h1>
          {personal.fullName} <span className="cv-headline">{personal.headline}</span>
        </h1>
        <Contacts personal={personal} order={['location', 'email', 'phone', 'github', 'portfolio']} />
      </header>
      {sections.map((section) => (
        <section key={section.id}>
          <h2>{section.title}</h2>
          <SectionBody
            section={section}
            entry={(item) => (
              <>
                <div className="cv-row">
                  <h3>{item.title}</h3>
                  <p>{[item.period, item.location].filter(Boolean).join('  |  ')}</p>
                </div>
                <Subtitle item={item} />
                <Bullets item={item} />
              </>
            )}
          />
        </section>
      ))}
    </article>
  )
}

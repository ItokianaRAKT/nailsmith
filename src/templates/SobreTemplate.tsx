import type { Cv } from './build-cv'
import { Bullets, Contacts, Photo, SectionBody, Subtitle } from './parts'

export function SobreTemplate({ cv: { personal, sections, language } }: { cv: Cv }) {
  return (
    <article className="cv cv-sobre" lang={language}>
      <header>
        <Photo src={personal.photo} />
        <div>
          <h1>{personal.fullName}</h1>
          <p className="cv-headline">{personal.headline}</p>
          <Contacts personal={personal} order={['email', 'phone', 'github', 'location', 'portfolio']} />
        </div>
      </header>
      {sections.map((section) => (
        <section key={section.id}>
          <h2>{section.title}</h2>
          <SectionBody
            section={section}
            entry={(item) => (
              <>
                <div>
                  <p>{item.period}</p>
                  <p>{item.location}</p>
                </div>
                <div>
                  <h3>{item.title}</h3>
                  <Subtitle item={item} />
                  <Bullets item={item} />
                </div>
              </>
            )}
          />
        </section>
      ))}
    </article>
  )
}

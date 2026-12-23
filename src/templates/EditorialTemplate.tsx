import { LANGUAGE_LEVELS } from '../schemas/section-kinds'
import type { Cv } from './build-cv'
import { Bullets, Contacts, Photo, SectionBody, Subtitle } from './parts'

export function EditorialTemplate({ cv: { personal, sections, language } }: { cv: Cv }) {
  return (
    <article className="cv cv-editorial" lang={language}>
      <header>
        <div>
          <h1>
            {personal.fullName} <span className="cv-headline">{personal.headline}</span>
          </h1>
          <Contacts personal={personal} order={['email', 'phone', 'location', 'github', 'portfolio']} />
        </div>
        <Photo src={personal.photo} />
      </header>
      {sections.map((section) => (
        <section key={section.id}>
          <h2>{section.title}</h2>
          <SectionBody
            section={section}
            languageLabel={(item) => `${item.title} (${LANGUAGE_LEVELS[language][item.level - 1]})`}
            entry={(item) => (
              <>
                <div>
                  <h3>{item.title}</h3>
                  <Subtitle item={item} />
                  <Bullets item={item} />
                </div>
                <div>
                  <p>{item.period}</p>
                  <p>{item.location}</p>
                </div>
              </>
            )}
          />
        </section>
      ))}
    </article>
  )
}

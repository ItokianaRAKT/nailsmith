import type { ReactNode } from 'react'
import type { Item, Personal, Section } from '../schemas/nailsmith.schema'

const ICONS = {
  email: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z',
  phone:
    'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .6 3.6 1 1 0 0 1-.2 1z',
  location: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z',
  github:
    'M12 1.5a10.5 10.5 0 0 0-3.3 20.5c.5.1.7-.2.7-.5v-2c-2.9.6-3.5-1.2-3.5-1.2-.5-1.2-1.2-1.5-1.2-1.5-1-.7.1-.7.1-.7 1 .1 1.600 1.100 1.600 1.100.9 1.600 2.400 1.100 3 .9.1-.7.4-1.100.7-1.400-2.300-.3-4.800-1.200-4.800-5.200 0-1.100.4-2.100 1.100-2.800-.1-.3-.5-1.300.1-2.800 0 0 .9-.3 2.900 1.100a10 10 0 0 1 5.200 0c2-1.400 2.900-1.100 2.900-1.100.6 1.500.2 2.500.1 2.800.7.7 1.100 1.700 1.100 2.800 0 4-2.500 4.900-4.800 5.200.4.3.7 1 .7 1.900v2.900c0 .3.2.6.7.5A10.500 10.500 0 0 0 12 1.500z',
  portfolio:
    'M3.9 12A3.1 3.1 0 0 1 7 8.900h4V7H7a5 5 0 0 0 0 10h4v-1.900H7A3.100 3.100 0 0 1 3.900 12zM8 13h8v-2H8zm9-6h-4v1.900h4a3.100 3.100 0 0 1 0 6.200h-4V17h4a5 5 0 0 0 0-10z',
}

type ContactKey = keyof typeof ICONS

const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

export function Contacts({ personal, order }: { personal: Personal; order: ContactKey[] }) {
  return (
    <ul className="cv-contacts">
      {order
        .filter((key) => personal[key])
        .map((key) => (
          <li key={key}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d={ICONS[key]} />
            </svg>
            <Contact kind={key} value={personal[key]} />
          </li>
        ))}
    </ul>
  )
}

function Contact({ kind, value }: { kind: ContactKey; value: string }) {
  if (kind === 'email') return <a href={`mailto:${value}`}>{value}</a>
  if (kind === 'phone' || kind === 'location') return <span>{value}</span>
  return (
    <a href={value} target="_blank" rel="noopener noreferrer">
      {shortUrl(value)}
    </a>
  )
}

export const Photo = ({ src }: { src: string }) => (src ? <img className="cv-photo" src={src} alt="" /> : null)

/** Second line of an entry: company or school, then stack. */
export function Subtitle({ item }: { item: Item }) {
  const text = [item.subtitle, item.stack].filter(Boolean).join(' · ')
  return text ? <p className="cv-subtitle">{text}</p> : null
}

export const Bullets = ({ item }: { item: Item }) =>
  item.bullets.length > 0 ? (
    <ul className="cv-bullets">
      {item.bullets.map((bullet) => (
        <li key={bullet.id}>{bullet.text}</li>
      ))}
    </ul>
  ) : null

const LanguageDots = (item: Item) => (
  <>
    <span>{item.title}</span>
    <span className="cv-dots" role="img" aria-label={`${item.level}/5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <i key={n} className={n <= item.level ? 'on' : ''} />
      ))}
    </span>
  </>
)

interface SectionBodyProps {
  section: Section
  /** Layout of an experience or education entry, specific to each template. */
  entry: (item: Item) => ReactNode
  /** Text shown instead of the level dots. */
  languageLabel?: (item: Item) => string
}

export function SectionBody({ section, entry, languageLabel }: SectionBodyProps) {
  const { kind, items } = section
  if (kind === 'profile') {
    return items.map((item) => (
      <p key={item.id} className="cv-paragraph">
        {item.title}
      </p>
    ))
  }
  if (kind === 'skills' || kind === 'languages') {
    const dots = kind === 'languages' && !languageLabel
    return (
      <ul className={dots ? 'cv-languages' : 'cv-grid'}>
        {items.map((item) => (
          <li key={item.id}>
            {dots ? LanguageDots(item) : kind === 'languages' ? languageLabel?.(item) : item.title}
          </li>
        ))}
      </ul>
    )
  }
  return items.map((item) => (
    <div key={item.id} className="cv-item">
      {entry(item)}
    </div>
  ))
}

import { describe, expect, it } from 'vitest'
import { looksForeign, translateText } from './translate'

describe('translateText', () => {
  it('translates known texts both ways, ignoring case and apostrophe style', () => {
    expect(translateText('Compétences', 'en')).toBe('Skills')
    expect(translateText('skills', 'fr')).toBe('Compétences')
    expect(translateText('Université d’Antananarivo', 'en')).toBe('University of Antananarivo')
    expect(translateText('Education', 'en')).toBe('Education')
  })

  it('translates periods but not sentences containing a month', () => {
    expect(translateText('Janvier - Mai 2024', 'en')).toBe('January - May 2024')
    expect(translateText('March 2023 – Present', 'fr')).toBe('Mars 2023 – Présent')
    expect(translateText('2018 - 2021', 'en')).toBe('2018 - 2021')
    expect(translateText('Refonte livrée en mai', 'en')).toBeNull()
  })
})

it('spots text left in the other language', () => {
  expect(looksForeign("Refonte de l'API avec mise en cache", 'en')).toBe(true)
  expect(looksForeign('Rebuilt the API with caching', 'fr')).toBe(true)
  expect(looksForeign('TypeScript, Node.js', 'en')).toBe(false)
})

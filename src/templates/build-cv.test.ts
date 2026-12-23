import { expect, it } from 'vitest'
import { seedInventory } from '../store/seed'
import { allIds, buildCv } from './build-cv'

it('drops unticked items, bullets and emptied sections', () => {
  const { cv } = buildCv(seedInventory, ['tunely', 'sly-2', 'licence'], 'fr')
  const experience = cv.sections.find((s) => s.id === 'experience')!
  expect(experience.items.map((i) => i.id)).toEqual(['sentinel', 'sly'])
  expect(experience.items[1]!.bullets.map((b) => b.id)).toEqual(['sly-1'])
  expect(cv.sections.map((s) => s.id)).not.toContain('education')
  expect(buildCv(seedInventory, allIds(seedInventory), 'fr').cv.sections).toEqual([])
})

it('translates the whole demo resume and leaves the inventory untouched', () => {
  const before = structuredClone(seedInventory)
  const { cv, untranslated } = buildCv(seedInventory, [], 'en')
  expect(untranslated).toEqual([])
  expect(cv.sections.map((s) => s.title)).toEqual(['Profile', 'Experience & Projects', 'Skills', 'Education', 'Languages'])
  expect(cv.sections[1]!.items[0]!.period).toBe('January - May 2024')
  expect(seedInventory).toEqual(before)
})

it('prefers server translations and lists what stays untranslated', () => {
  const inventory = structuredClone(seedInventory)
  inventory.sections[1]!.items[0]!.bullets[0]!.text = "Refonte de l'API avec mise en cache"
  expect(buildCv(inventory, [], 'en').untranslated).toEqual(["Refonte de l'API avec mise en cache"])
  const { cv, untranslated } = buildCv(inventory, [], 'en', { "Refonte de l'API avec mise en cache": 'Rebuilt the API with caching' })
  expect(untranslated).toEqual([])
  expect(cv.sections[1]!.items[0]!.bullets[0]!.text).toBe('Rebuilt the API with caching')
})

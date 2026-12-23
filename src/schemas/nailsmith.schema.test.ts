import { describe, expect, it } from 'vitest'
import { seedInventory } from '../store/seed'
import { inventoryErrors, inventorySchema, linkSchema, personalSchema, toSafeUrl } from './nailsmith.schema'

describe('links', () => {
  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
    'vbscript:x',
    'ftp://example.com',
    'https://user:pass@example.com',
    'pas un lien',
  ])('rejects %j', (url) => {
    expect(toSafeUrl(url)).toBeNull()
    expect(linkSchema.safeParse(url).success).toBe(false)
  })

  it('normalizes http(s) links and accepts an empty one', () => {
    expect(linkSchema.parse('alexandre.dev')).toBe('https://alexandre.dev/')
    expect(linkSchema.parse('http://alexandre.dev/cv')).toBe('http://alexandre.dev/cv')
    expect(linkSchema.parse('')).toBe('')
  })

  it('only accepts github.com as GitHub link', () => {
    const { github } = personalSchema.shape
    expect(github.parse('github.com/alex')).toBe('https://github.com/alex')
    expect(github.safeParse('https://github.com.evil.dev/alex').success).toBe(false)
    expect(github.safeParse('javascript:alert(1)').success).toBe(false)
  })
})

describe('inventory', () => {
  it('accepts the demo data unchanged', () => {
    expect(inventorySchema.parse(seedInventory)).toEqual(seedInventory)
  })

  it('rejects unknown keys, duplicate ids and non-image photos', () => {
    expect(inventorySchema.safeParse({ ...seedInventory, admin: true }).success).toBe(false)
    const [first] = seedInventory.sections
    expect(inventorySchema.safeParse({ ...seedInventory, sections: [first, first] }).success).toBe(false)
    expect(personalSchema.shape.photo.safeParse('data:image/svg+xml;base64,AAAA').success).toBe(false)
  })

  it('reports errors by field path', () => {
    const draft = structuredClone(seedInventory)
    draft.personal.email = 'nope'
    draft.sections[1]!.items[0]!.bullets[0]!.text = ' '
    expect(Object.keys(inventoryErrors(draft))).toEqual(['personal.email', 'sections.1.items.0.bullets.0.text'])
  })
})

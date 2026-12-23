import { afterEach, describe, expect, it, vi } from 'vitest'
import { forgeContent, type ForgeRequest } from '../schemas/forge.schema'
import { seedInventory } from '../store/seed'
import { createApi } from './client'

const request: ForgeRequest = {
  ...forgeContent(seedInventory),
  language: 'fr',
  offer: { title: 'Backend developer', description: 'SQLite, Hono, scraping' },
  selectedIds: [],
}
const stubFetch = (body: unknown, status = 200) => {
  const mock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', mock)
  return mock
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('offline engine', () => {
  const api = createApi('')

  it('keeps matching projects and skills, and never touches the network', async () => {
    const fetchMock = stubFetch({})
    const { selectedIds } = await api.forge(request)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(selectedIds).toEqual(expect.arrayContaining(['sly', 'sly-1', 'skill-hono', 'skill-sqlite', 'licence', 'lang-fr']))
    expect(selectedIds).not.toContain('sentinel')
    expect(selectedIds).not.toContain('skill-docker')
  })

  it('matches an English offer against French texts', async () => {
    const { selectedIds } = await api.forge({ ...request, offer: { title: 'Real-time voting', description: '' } })
    expect(selectedIds).toContain('tunely')
    expect(selectedIds).not.toContain('sly')
  })

  it('keeps everything when nothing matches', async () => {
    const { selectedIds } = await api.forge({ ...request, offer: { title: 'Boulanger', description: '' } })
    expect(selectedIds).toEqual(expect.arrayContaining(['sentinel', 'sly', 'tunely', 'skill-git']))
  })
})

describe('remote client', () => {
  const api = createApi('https://api.example.com/')

  it('posts the forge request without contact details', async () => {
    const fetchMock = stubFetch({ selectedIds: ['sly'], translations: { Profil: 'Profile' } })
    await expect(api.forge(request)).resolves.toEqual({ selectedIds: ['sly'], translations: { Profil: 'Profile' } })
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('https://api.example.com/api/forge')
    expect(init?.method).toBe('POST')
    expect(init?.body).not.toContain(seedInventory.personal.email)
  })

  it('rejects malformed answers and HTTP errors', async () => {
    stubFetch({ selectedIds: 'all' })
    await expect(api.forge(request)).rejects.toThrow('Réponse du serveur invalide')
    stubFetch({}, 500)
    await expect(api.getInventory()).rejects.toMatchObject({ status: 500 })
    stubFetch({ ...seedInventory, personal: { ...seedInventory.personal, portfolio: 'javascript:alert(1)' } })
    await expect(api.getInventory()).rejects.toThrow('Réponse du serveur invalide')
  })

  it('treats 404 as an empty server inventory', async () => {
    stubFetch({}, 404)
    await expect(api.getInventory()).resolves.toBeNull()
  })

  it('aborts after the timeout', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', (_: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal!.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      }),
    )
    const result = expect(api.getInventory()).rejects.toThrow('trop de temps')
    await vi.advanceTimersByTimeAsync(10_000)
    await result
  })

  it('refuses a non-http base URL', () => {
    expect(() => createApi('javascript:alert(1)')).toThrow()
  })
})

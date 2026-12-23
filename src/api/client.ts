import { z } from 'zod'
import { forgeRequestSchema, forgeResponseSchema, type ForgeRequest, type ForgeResponse } from '../schemas/forge.schema'
import { inventorySchema, type Inventory } from '../schemas/nailsmith.schema'
import { forgeLocally } from './local-engine'

const INVENTORY_TIMEOUT_MS = 10_000
/** Longer: the server waits for a language model. */
const FORGE_TIMEOUT_MS = 60_000

export class ApiError extends Error {
  readonly status: number | undefined

  constructor(message: string, status?: number, cause?: unknown) {
    super(message, { cause })
    this.status = status
  }
}

export function createApi(url: string | undefined) {
  const baseUrl = url ? z.url({ protocol: /^https?$/ }).parse(url).replace(/\/+$/, '') : null

  async function request<T>(
    path: string,
    schema: z.ZodType<T>,
    options: { method?: string; body?: unknown; timeout: number; signal?: AbortSignal | undefined },
  ): Promise<T> {
    const timeout = new AbortController()
    const timer = setTimeout(() => timeout.abort(), options.timeout)
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        method: options.method ?? 'GET',
        headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
        body: options.body ? JSON.stringify(options.body) : null,
        signal: options.signal ? AbortSignal.any([timeout.signal, options.signal]) : timeout.signal,
      })
      if (!response.ok) throw new ApiError(`Le serveur a répondu avec une erreur (${response.status})`, response.status)
      return schema.parse(await response.json())
    } catch (error) {
      if (error instanceof ApiError) throw error
      if (timeout.signal.aborted) throw new ApiError('Le serveur met trop de temps à répondre', undefined, error)
      if (error instanceof z.ZodError || error instanceof SyntaxError)
        throw new ApiError('Réponse du serveur invalide', undefined, error)
      throw new ApiError('Serveur injoignable', undefined, error)
    } finally {
      clearTimeout(timer)
    }
  }

  return {
    isRemote: baseUrl !== null,

    /** Null when the server holds no inventory yet (404). Remote mode only. */
    async getInventory(): Promise<Inventory | null> {
      try {
        return await request('/api/inventory', inventorySchema, { timeout: INVENTORY_TIMEOUT_MS })
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null
        throw error
      }
    },

    /** Remote mode only. */
    putInventory: (inventory: Inventory): Promise<Inventory> =>
      request('/api/inventory', inventorySchema, { method: 'PUT', body: inventory, timeout: INVENTORY_TIMEOUT_MS }),

    /** Selection and translation, by the server or by the offline engine when no URL is set. */
    async forge(input: ForgeRequest, signal?: AbortSignal): Promise<ForgeResponse> {
      const body = forgeRequestSchema.parse(input)
      if (!baseUrl) return forgeLocally(body)
      return request('/api/forge', forgeResponseSchema, { method: 'POST', body, timeout: FORGE_TIMEOUT_MS, signal })
    },
  }
}

export const api = createApi(import.meta.env.VITE_API_URL)

import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import {
  emptyPublicSensitiveData,
  loadPublicSensitiveData,
  publicSensitiveDataSchema,
} from '../../src/lib/sensitive'

const validData = {
  contacts: {
    email: { value: 'f***@example.test', masked: true },
  },
  compensation: {
    'fixture-role-2023': { value: '•••', masked: true },
  },
}

function createFunctionClient(result: unknown): SupabaseClient {
  return {
    functions: {
      invoke: vi.fn().mockResolvedValue(result),
    },
  } as unknown as SupabaseClient
}

describe('public sensitive client', () => {
  it('accepts only the expected filtered response shape', () => {
    expect(publicSensitiveDataSchema.safeParse(validData).success).toBe(true)
    expect(publicSensitiveDataSchema.safeParse({ ...validData, contacts: { email: { value: 'x' } } }).success).toBe(false)
    expect(publicSensitiveDataSchema.safeParse({ ...validData, compensation: [] }).success).toBe(false)
  })

  it('returns empty sensitive data when Supabase is not configured', async () => {
    await expect(loadPublicSensitiveData(null)).resolves.toEqual(emptyPublicSensitiveData())
  })

  it('loads and validates a successful filtered response', async () => {
    const client = createFunctionClient({ data: validData, error: null })

    await expect(loadPublicSensitiveData(client)).resolves.toEqual(validData)
    expect(client.functions.invoke).toHaveBeenCalledWith('public-sensitive', {
      method: 'GET',
      timeout: 4000,
    })
  })

  it('fails closed for function errors, invalid responses, and thrown errors', async () => {
    await expect(loadPublicSensitiveData(createFunctionClient({
      data: null,
      error: { message: 'unavailable' },
    }))).resolves.toEqual(emptyPublicSensitiveData())
    await expect(loadPublicSensitiveData(createFunctionClient({
      data: { contacts: { email: { value: 'raw@example.test' } } },
      error: null,
    }))).resolves.toEqual(emptyPublicSensitiveData())

    const throwingClient = {
      functions: {
        invoke: vi.fn().mockRejectedValue(new Error('timeout')),
      },
    } as unknown as SupabaseClient
    await expect(loadPublicSensitiveData(throwingClient)).resolves.toEqual(emptyPublicSensitiveData())
  })
})

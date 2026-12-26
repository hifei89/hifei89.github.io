import { describe, expect, it } from 'vitest'
import { readSupabasePublicConfig } from '../../src/lib/supabase'

describe('Supabase public configuration', () => {
  it('returns null when URL or publishable key is missing', () => {
    expect(readSupabasePublicConfig({})).toBeNull()
    expect(readSupabasePublicConfig({ VITE_SUPABASE_URL: 'https://example.supabase.co' })).toBeNull()
    expect(readSupabasePublicConfig({ VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example' })).toBeNull()
  })

  it('accepts an HTTPS Supabase URL and trims a trailing slash', () => {
    expect(readSupabasePublicConfig({
      VITE_SUPABASE_URL: ' https://example.supabase.co/ ',
      VITE_SUPABASE_PUBLISHABLE_KEY: ' sb_publishable_example ',
    })).toEqual({
      url: 'https://example.supabase.co',
      publishableKey: 'sb_publishable_example',
    })
  })

  it('allows HTTP only for localhost development', () => {
    expect(readSupabasePublicConfig({
      VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_local',
    })).not.toBeNull()
    expect(readSupabasePublicConfig({
      VITE_SUPABASE_URL: 'http://example.com',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
    })).toBeNull()
  })

  it('rejects malformed URLs', () => {
    expect(readSupabasePublicConfig({
      VITE_SUPABASE_URL: 'not-a-url',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
    })).toBeNull()
  })

  it('reads only the public URL and publishable key variables', () => {
    const environment = {
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
      VITE_SUPABASE_SECRET_KEY: 'not-read-by-the-client',
    }

    const config = readSupabasePublicConfig(environment)

    expect(config).toEqual({
      url: 'https://example.supabase.co',
      publishableKey: 'sb_publishable_example',
    })
    expect(JSON.stringify(config)).not.toContain('not-read-by-the-client')
  })
})

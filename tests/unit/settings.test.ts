import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SITE_SETTINGS,
  loadSiteSettings,
  mapSiteSettingsRow,
} from '../../src/lib/settings'

const validRow = {
  default_theme: 'modern',
  default_color_mode: 'dark',
  enabled_themes: ['classic', 'modern'],
  email_visibility: 'mask',
  phone_visibility: 'hide',
  salary_visibility: 'show',
}

function createQueryClient(result: { data: unknown; error: null | { message: string } } | Error): SupabaseClient {
  return {
    from() {
      return {
        select() {
          return {
            eq() {
              return {
                abortSignal() {
                  return {
                    async single() {
                      if (result instanceof Error) {
                        throw result
                      }
                      return result
                    },
                  }
                },
              }
            },
          }
        },
      }
    },
  } as unknown as SupabaseClient
}

describe('site settings', () => {
  it('maps a valid database row into normalized camelCase settings', () => {
    expect(mapSiteSettingsRow(validRow)).toEqual({
      defaultTheme: 'modern',
      defaultColorMode: 'dark',
      enabledThemes: ['classic', 'modern'],
      emailVisibility: 'mask',
      phoneVisibility: 'hide',
      salaryVisibility: 'show',
    })
  })

  it('rejects malformed rows and unknown visibility values', () => {
    expect(mapSiteSettingsRow({ ...validRow, email_visibility: 'obscure' })).toBeNull()
    expect(mapSiteSettingsRow({ ...validRow, default_theme: 'neon' })).toBeNull()
    expect(mapSiteSettingsRow({ ...validRow, extra_field: true })).toBeNull()
    expect(mapSiteSettingsRow(null)).toBeNull()
  })

  it('falls back to the documented defaults when no client is configured', async () => {
    await expect(loadSiteSettings(null)).resolves.toEqual(DEFAULT_SITE_SETTINGS)
  })

  it('returns mapped settings from a successful query', async () => {
    const client = createQueryClient({ data: validRow, error: null })

    await expect(loadSiteSettings(client)).resolves.toEqual(mapSiteSettingsRow(validRow))
  })

  it('falls back safely when the query returns an error, invalid data, or throws', async () => {
    await expect(loadSiteSettings(createQueryClient({
      data: null,
      error: { message: 'network unavailable' },
    }))).resolves.toEqual(DEFAULT_SITE_SETTINGS)
    await expect(loadSiteSettings(createQueryClient({
      data: { ...validRow, email_visibility: 'invalid' },
      error: null,
    }))).resolves.toEqual(DEFAULT_SITE_SETTINGS)
    await expect(loadSiteSettings(createQueryClient(new Error('timeout')))).resolves.toEqual(
      DEFAULT_SITE_SETTINGS,
    )
  })

  it('uses the approved fallback values', () => {
    expect(DEFAULT_SITE_SETTINGS).toEqual({
      defaultTheme: 'classic',
      defaultColorMode: 'light',
      enabledThemes: ['classic', 'modern', 'minimal'],
      emailVisibility: 'show',
      phoneVisibility: 'mask',
      salaryVisibility: 'hide',
    })
  })
})

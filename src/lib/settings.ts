import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import {
  BUILT_IN_APPEARANCE_SETTINGS,
  normalizeAppearanceSettings,
  type AppearanceSettings,
} from './themeResolver'

export const VISIBILITY_VALUES = ['show', 'mask', 'hide'] as const
export type Visibility = (typeof VISIBILITY_VALUES)[number]

export interface SiteSettings extends AppearanceSettings {
  emailVisibility: Visibility
  phoneVisibility: Visibility
  salaryVisibility: Visibility
}

export const DEFAULT_SITE_SETTINGS: Readonly<SiteSettings> = Object.freeze({
  ...BUILT_IN_APPEARANCE_SETTINGS,
  enabledThemes: [...BUILT_IN_APPEARANCE_SETTINGS.enabledThemes],
  emailVisibility: 'show',
  phoneVisibility: 'mask',
  salaryVisibility: 'hide',
})

const visibilitySchema = z.enum(VISIBILITY_VALUES)

export const siteSettingsRowSchema = z.strictObject({
  default_theme: z.enum(['classic', 'modern', 'minimal']),
  default_color_mode: z.enum(['light', 'dark']),
  enabled_themes: z.array(z.enum(['classic', 'modern', 'minimal'])).min(1).max(3),
  email_visibility: visibilitySchema,
  phone_visibility: visibilitySchema,
  salary_visibility: visibilitySchema,
})

export type SiteSettingsRow = z.infer<typeof siteSettingsRowSchema>

export function mapSiteSettingsRow(row: unknown): SiteSettings | null {
  const parsed = siteSettingsRowSchema.safeParse(row)
  if (!parsed.success) {
    return null
  }

  const data = parsed.data
  const appearance = normalizeAppearanceSettings({
    defaultTheme: data.default_theme,
    defaultColorMode: data.default_color_mode,
    enabledThemes: data.enabled_themes,
  })

  return {
    ...appearance,
    emailVisibility: data.email_visibility,
    phoneVisibility: data.phone_visibility,
    salaryVisibility: data.salary_visibility,
  }
}

const SETTINGS_COLUMNS = [
  'default_theme',
  'default_color_mode',
  'enabled_themes',
  'email_visibility',
  'phone_visibility',
  'salary_visibility',
].join(',')

export async function loadSiteSettings(
  client: SupabaseClient | null,
  timeoutMs = 4000,
): Promise<SiteSettings> {
  if (!client) {
    return DEFAULT_SITE_SETTINGS
  }

  try {
    const { data, error } = await client
      .from('site_settings')
      .select(SETTINGS_COLUMNS)
      .eq('id', 1)
      .abortSignal(AbortSignal.timeout(timeoutMs))
      .single()

    if (error || !data) {
      return DEFAULT_SITE_SETTINGS
    }

    return mapSiteSettingsRow(data) ?? DEFAULT_SITE_SETTINGS
  } catch {
    return DEFAULT_SITE_SETTINGS
  }
}

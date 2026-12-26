import { describe, expect, it } from 'vitest'
import {
  BUILT_IN_APPEARANCE_SETTINGS,
  normalizeAppearanceSettings,
  resolveAppearance,
  type AppearanceSettingsInput,
} from '../../src/lib/themeResolver'

describe('appearance resolution', () => {
  it('uses Classic light with all themes enabled when no data is available', () => {
    const result = resolveAppearance()

    expect(result.theme).toBe('classic')
    expect(result.colorMode).toBe('light')
    expect(result.settings.enabledThemes).toEqual(['classic', 'modern', 'minimal'])
    expect(result.settings).toEqual(BUILT_IN_APPEARANCE_SETTINGS)
  })

  it('uses a saved valid theme and color mode when the theme is enabled', () => {
    const result = resolveAppearance({
      savedTheme: 'modern',
      savedColorMode: 'dark',
      settings: {
        defaultTheme: 'classic',
        defaultColorMode: 'light',
        enabledThemes: ['classic', 'modern'],
      },
    })

    expect(result.theme).toBe('modern')
    expect(result.colorMode).toBe('dark')
  })

  it('ignores a saved theme that has been disabled and uses the default', () => {
    const result = resolveAppearance({
      savedTheme: 'minimal',
      settings: {
        defaultTheme: 'modern',
        defaultColorMode: 'light',
        enabledThemes: ['classic', 'modern'],
      },
    })

    expect(result.theme).toBe('modern')
  })

  it('ignores invalid saved values while preserving valid ones', () => {
    const result = resolveAppearance({
      savedTheme: 'unknown-theme',
      savedColorMode: 'dark',
    })

    expect(result.theme).toBe('classic')
    expect(result.colorMode).toBe('dark')
  })

  it('falls back to the first enabled canonical theme when the configured default is unavailable', () => {
    const result = resolveAppearance({
      settings: {
        defaultTheme: 'classic',
        defaultColorMode: 'dark',
        enabledThemes: ['minimal', 'modern'],
      },
    })

    expect(result.theme).toBe('modern')
    expect(result.colorMode).toBe('dark')
  })

  it('normalizes unknown theme IDs and duplicate ordering to the registered order', () => {
    const settings = normalizeAppearanceSettings({
      defaultTheme: 'modern',
      defaultColorMode: 'sepia',
      enabledThemes: ['minimal', 'neon', 'classic', 'minimal'],
    })

    expect(settings).toEqual({
      defaultTheme: 'classic',
      defaultColorMode: 'light',
      enabledThemes: ['classic', 'minimal'],
    })
  })

  it('falls back to all built-in themes when the enabled theme list is invalid or empty', () => {
    expect(normalizeAppearanceSettings({ enabledThemes: [] })).toEqual(BUILT_IN_APPEARANCE_SETTINGS)
    expect(normalizeAppearanceSettings({ enabledThemes: 'classic' as unknown })).toEqual(
      BUILT_IN_APPEARANCE_SETTINGS,
    )
  })

  it('falls back to safe defaults when settings contain only invalid values', () => {
    const invalid: AppearanceSettingsInput = {
      defaultTheme: 'neon',
      defaultColorMode: 'sepia',
      enabledThemes: ['unknown'],
    }

    const result = resolveAppearance({ settings: invalid })

    expect(result.theme).toBe('classic')
    expect(result.colorMode).toBe('light')
    expect(result.settings.enabledThemes).toEqual(['classic', 'modern', 'minimal'])
  })
})
